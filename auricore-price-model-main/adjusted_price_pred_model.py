import json
import pandas as pd
import numpy as np
import os
import sys
from pathlib import Path
import argparse
import joblib
import logging

# SageMaker-compatible imports
from sklearn.model_selection import train_test_split, KFold
from sklearn.preprocessing import LabelEncoder, RobustScaler
from sklearn.multioutput import MultiOutputRegressor
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
import xgboost as xgb
from xgboost import XGBRegressor

# Try importing LightGBM (may not be available in all SageMaker environments)
try:
    import lightgbm as lgb
    LIGHTGBM_AVAILABLE = True
except ImportError:
    LIGHTGBM_AVAILABLE = False
    print("LightGBM not available, using alternative models")

import warnings
warnings.filterwarnings('ignore')

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def parse_dynamodb_item(item):
    """Parse a DynamoDB item format to flat dictionary"""
    parsed = {}
    item_data = item.get('Item', item)
    
    for key, value_dict in item_data.items():
        if isinstance(value_dict, dict):
            if 'S' in value_dict:
                parsed[key] = value_dict['S']
            elif 'N' in value_dict:
                try:
                    if value_dict['N'].lower() in ['true', 'false']:
                        parsed[key] = value_dict['N'].lower() == 'true'
                    else:
                        parsed[key] = float(value_dict['N'])
                except ValueError:
                    logger.warning(f"Could not convert '{value_dict['N']}' to float for field '{key}', setting to NaN")
                    parsed[key] = np.nan
            elif 'BOOL' in value_dict:
                parsed[key] = value_dict['BOOL']
            elif 'L' in value_dict:
                parsed[key] = value_dict['L']
            elif 'M' in value_dict:
                parsed[key] = value_dict['M']
            else:
                parsed[key] = value_dict
        else:
            parsed[key] = value_dict
    
    return parsed

def load_dynamodb_json(filepath):
    """Load DynamoDB JSON file (JSONL format)"""
    items = []
    
    with open(filepath, 'r') as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    items.append(json.loads(line))
                except json.JSONDecodeError as e:
                    logger.warning(f"Could not parse line in {filepath}")
                    continue
    
    parsed_items = [parse_dynamodb_item(item) for item in items]
    return pd.DataFrame(parsed_items)

def load_cleaned_data(data_dir):
    """Load and combine all cleaned JSON files from data directory"""
    logger.info("Loading cleaned data files...")
    
    all_dataframes = []
    data_path = Path(data_dir)
    
    # Look for all .json files in the data directory
    json_files = list(data_path.glob('*.json'))
    
    if not json_files:
        logger.warning(f"No JSON files found in {data_dir}")
        return None
    
    for filepath in json_files:
        logger.info(f"Loading {filepath}...")
        df = load_dynamodb_json(filepath)
        logger.info(f"  - Loaded {len(df)} products")
        all_dataframes.append(df)
    
    if all_dataframes:
        combined_df = pd.concat(all_dataframes, ignore_index=True)
        logger.info(f"Total products loaded: {len(combined_df)}")
        return combined_df
    else:
        raise ValueError("No data files could be loaded!")

def validate_and_clean_prices(df, price_columns):
    """Validate and clean price data"""
    logger.info("Validating price data...")
    
    df_clean = df.copy()
    
    # Remove obviously invalid prices
    for col in price_columns:
        if col in df_clean.columns:
            # Remove negative prices and extremely high outliers
            invalid_mask = (df_clean[col] < 0) | (df_clean[col] > 50000)
            invalid_count = invalid_mask.sum()
            if invalid_count > 0:
                logger.info(f"Removing {invalid_count} invalid prices from {col}")
                df_clean.loc[invalid_mask, col] = np.nan
    
    return df_clean

def handle_missing_prices(df, price_columns):
    """Handle missing price values using intelligent imputation"""
    logger.info("Handling missing prices...")
    
    df_imputed = df.copy()
    available_price_cols = [col for col in price_columns if col in df_imputed.columns]
    
    imputation_count = 0
    
    # Define typical depreciation rates for each condition
    depreciation_rates = {
        'new_price': 1.0,
        'like_new_price': 0.85,
        'excellent_price': 0.75,
        'good_price': 0.65,
        'fair_price': 0.55
    }
    
    for idx, row in df_imputed.iterrows():
        available_prices = {}
        for col in available_price_cols:
            if pd.notna(row[col]):
                available_prices[col] = row[col]
        
        if len(available_prices) > 0 and len(available_prices) < len(available_price_cols):
            # Find reference price
            reference_price = None
            reference_rate = None
            
            for col, price in available_prices.items():
                if col in depreciation_rates:
                    reference_price = price
                    reference_rate = depreciation_rates[col]
                    break
            
            if reference_price is not None and reference_rate is not None:
                base_price = reference_price / reference_rate
                
                for col in available_price_cols:
                    if pd.isna(row[col]) and col in depreciation_rates:
                        estimated_price = base_price * depreciation_rates[col]
                        noise_factor = np.random.normal(1.0, 0.05)
                        estimated_price *= noise_factor
                        df_imputed.loc[idx, col] = max(0, estimated_price)
                        imputation_count += 1
    
    logger.info(f"Imputed {imputation_count} missing price values")
    return df_imputed

def create_enhanced_features(df):
    """Create enhanced features"""
    logger.info("Creating enhanced features...")
    
    df_features = df.copy()
    
    # Price-based features
    price_cols = ['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']
    available_price_cols = [col for col in price_cols if col in df_features.columns]
    
    if len(available_price_cols) > 1:
        price_matrix = df_features[available_price_cols]
        
        df_features['price_mean'] = price_matrix.mean(axis=1)
        df_features['price_std'] = price_matrix.std(axis=1).fillna(0)
        df_features['price_cv'] = (df_features['price_std'] / df_features['price_mean']).replace([np.inf, -np.inf], 0).fillna(0)
        df_features['price_range_pct'] = ((price_matrix.max(axis=1) - price_matrix.min(axis=1)) / price_matrix.mean(axis=1)).replace([np.inf, -np.inf], 0).fillna(0)
        df_features['price_availability'] = price_matrix.notna().sum(axis=1)
    
    # Brand analysis
    if 'brand' in df_features.columns:
        brand_stats = df_features.groupby('brand').agg({
            'price_mean': ['mean', 'std', 'count'] if 'price_mean' in df_features.columns else 'price_mean'
        }).round(2)
        
        if 'price_mean' in df_features.columns:
            brand_stats.columns = ['brand_avg_price', 'brand_price_std', 'brand_product_count']
            brand_stats = brand_stats.reset_index()
            brand_stats['brand_price_std'] = brand_stats['brand_price_std'].fillna(0)
            
            df_features = df_features.merge(brand_stats, on='brand', how='left')
            df_features['brand_price_premium'] = (
                df_features['price_mean'] / df_features['brand_avg_price']
            ).replace([np.inf, -np.inf], 1).fillna(1)
    
    # Category-specific features
    if 'category' in df_features.columns and 'price_mean' in df_features.columns:
        category_stats = df_features.groupby('category').agg({
            'price_mean': ['mean', 'median', 'std']
        }).round(2)
        category_stats.columns = ['category_avg_price', 'category_median_price', 'category_price_std']
        category_stats = category_stats.reset_index()
        category_stats['category_price_std'] = category_stats['category_price_std'].fillna(0)
        
        df_features = df_features.merge(category_stats, on='category', how='left')
    
    # Text-based features
    if 'model' in df_features.columns:
        df_features['model_word_count'] = df_features['model'].astype(str).apply(lambda x: len(x.split()))
        df_features['model_char_count'] = df_features['model'].astype(str).apply(len)
    
    if 'colorway' in df_features.columns:
        df_features['colorway_word_count'] = df_features['colorway'].astype(str).apply(lambda x: len(x.split()))
    
    # Luxury keywords feature
    if 'model' in df_features.columns:
        luxury_keywords = ['limited', 'exclusive', 'special', 'edition', 'premium', 'signature']
        df_features['has_luxury_keywords'] = df_features['model'].astype(str).str.lower().apply(
            lambda x: any(keyword in x for keyword in luxury_keywords)
        ).astype(int)
    
    return df_features

def prepare_features_for_training(df):
    """Prepare features for training"""
    logger.info("Preparing features for training...")
    
    # Price columns
    price_columns = ['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']
    available_price_cols = [col for col in price_columns if col in df.columns]
    
    if not available_price_cols:
        raise ValueError("No price columns found in data")
    
    # Clean and impute prices
    df_validated = validate_and_clean_prices(df, available_price_cols)
    df_imputed = handle_missing_prices(df_validated, available_price_cols)
    df_features = create_enhanced_features(df_imputed)
    
    # Select features
    core_features = ['brand', 'model', 'category', 'gender', 'colorway']
    price_features = ['price_mean', 'price_std', 'price_cv', 'price_range_pct', 'price_availability']
    brand_features = ['brand_avg_price', 'brand_price_std', 'brand_product_count', 'brand_price_premium']
    category_features = ['category_avg_price', 'category_median_price', 'category_price_std']
    text_features = ['model_word_count', 'colorway_word_count', 'model_char_count', 'has_luxury_keywords']
    
    all_features = core_features + price_features + brand_features + category_features + text_features
    available_features = [col for col in all_features if col in df_features.columns]
    
    # Handle missing values
    for col in available_features:
        if df_features[col].dtype == 'object':
            df_features[col] = df_features[col].fillna('unknown')
        else:
            df_features[col] = df_features[col].fillna(df_features[col].median())
    
    # Ensure no NaN values in target columns
    for col in available_price_cols:
        if col in df_features.columns:
            nan_count = df_features[col].isna().sum()
            if nan_count > 0:
                logger.info(f"Filling {nan_count} NaN values in {col} with median")
                median_val = df_features[col].median()
                if pd.isna(median_val):
                    median_val = 100.0  # Default fallback
                df_features[col] = df_features[col].fillna(median_val)
    
    # Remove rows with any remaining NaN values in targets
    target_mask = df_features[available_price_cols].notna().all(axis=1)
    df_final = df_features[target_mask].copy()
    
    logger.info(f"Final dataset: {len(df_final)} products")
    logger.info(f"Features: {len(available_features)}")
    logger.info(f"Targets: {available_price_cols}")
    
    return df_final, available_features, available_price_cols

def encode_features(df, feature_cols, fit_encoders=True, encoders=None, scalers=None):
    """Encode features for training/inference"""
    logger.info("Encoding features...")
    
    df_encoded = df.copy()
    
    if fit_encoders:
        encoders = {}
        scalers = {}
    
    for col in feature_cols:
        if col in df_encoded.columns:
            if df_encoded[col].dtype == 'object':
                if fit_encoders:
                    le = LabelEncoder()
                    df_encoded[col] = le.fit_transform(df_encoded[col])
                    encoders[col] = le
                else:
                    if col in encoders:
                        le = encoders[col]
                        # Handle unseen categories
                        df_encoded[col] = df_encoded[col].apply(
                            lambda x: le.transform([x])[0] if x in le.classes_ else -1
                        )
            else:
                # Numerical feature scaling
                if fit_encoders:
                    clean_values = df_encoded[col].replace([np.inf, -np.inf], np.nan).dropna()
                    if len(clean_values) > 0:
                        scaler = RobustScaler()
                        scaler.fit(clean_values.values.reshape(-1, 1))
                        
                        cleaned_col = df_encoded[col].replace([np.inf, -np.inf], np.nan)
                        cleaned_col = cleaned_col.fillna(clean_values.median())
                        df_encoded[col] = scaler.transform(cleaned_col.values.reshape(-1, 1)).ravel()
                        scalers[col] = scaler
                    else:
                        df_encoded[col] = 0
                        scalers[col] = None
                else:
                    if col in scalers and scalers[col] is not None:
                        scaler = scalers[col]
                        cleaned_col = df_encoded[col].replace([np.inf, -np.inf], np.nan)
                        cleaned_col = cleaned_col.fillna(0)
                        df_encoded[col] = scaler.transform(cleaned_col.values.reshape(-1, 1)).ravel()
    
    return df_encoded, encoders, scalers

class SageMakerEnsembleRegressor:
    """SageMaker-compatible ensemble regressor"""
    
    def __init__(self):
        # XGBoost (always available)
        self.xgb_model = MultiOutputRegressor(XGBRegressor(
            n_estimators=150,
            max_depth=6,
            learning_rate=0.08,
            subsample=0.85,
            colsample_bytree=0.85,
            min_child_weight=5,
            reg_alpha=0.3,
            reg_lambda=0.3,
            random_state=42,
            n_jobs=-1
        ))
        
        # Random Forest (always available)
        self.rf_model = MultiOutputRegressor(RandomForestRegressor(
            n_estimators=100,
            max_depth=8,
            min_samples_split=10,
            min_samples_leaf=5,
            max_features='sqrt',
            random_state=42,
            n_jobs=-1
        ))
        
        # Ridge Regression (fallback)
        self.ridge_model = MultiOutputRegressor(Ridge(
            alpha=1.0,
            random_state=42
        ))
        
        self.models = [self.xgb_model, self.rf_model, self.ridge_model]
        
        # LightGBM if available
        if LIGHTGBM_AVAILABLE:
            self.lgb_model = MultiOutputRegressor(lgb.LGBMRegressor(
                n_estimators=150,
                max_depth=6,
                learning_rate=0.08,
                feature_fraction=0.8,
                bagging_fraction=0.8,
                bagging_freq=5,
                reg_alpha=0.2,
                reg_lambda=0.2,
                random_state=42,
                n_jobs=-1,
                verbose=-1
            ))
            self.models.append(self.lgb_model)
            self.weights = [0.35, 0.25, 0.15, 0.25]  # XGB, RF, Ridge, LGB
        else:
            self.weights = [0.5, 0.3, 0.2]  # XGB, RF, Ridge
    
    def fit(self, X, y):
        """Fit all models"""
        if np.any(np.isnan(y)) or np.any(np.isinf(y)):
            raise ValueError("Target data contains NaN or infinite values")
        if np.any(np.isnan(X)) or np.any(np.isinf(X)):
            raise ValueError("Feature data contains NaN or infinite values")
            
        for model in self.models:
            model.fit(X, y)
        return self
    
    def predict(self, X):
        """Make weighted ensemble predictions"""
        predictions = []
        for model in self.models:
            pred = model.predict(X)
            predictions.append(pred)
        
        # Weighted average
        ensemble_pred = np.zeros_like(predictions[0])
        for i, (pred, weight) in enumerate(zip(predictions, self.weights)):
            ensemble_pred += weight * pred
        
        return ensemble_pred

def train_model_with_cv(X_train, y_train, X_test, y_test):
    """Train model with cross-validation"""
    logger.info("Training with cross-validation...")
    
    # Check for invalid values
    x_nan_count = np.isnan(X_train).sum().sum()
    x_inf_count = np.isinf(X_train).sum().sum()
    y_nan_count = np.isnan(y_train).sum().sum()
    y_inf_count = np.isinf(y_train).sum().sum()
    
    logger.info(f"X_train: {x_nan_count} NaN, {x_inf_count} infinite values")
    logger.info(f"y_train: {y_nan_count} NaN, {y_inf_count} infinite values")
    
    if x_nan_count > 0 or x_inf_count > 0 or y_nan_count > 0 or y_inf_count > 0:
        raise ValueError("Training data contains invalid values")
    
    # Create model
    model = SageMakerEnsembleRegressor()
    
    # Cross-validation
    cv_scores = []
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    
    logger.info("Performing 5-fold cross-validation...")
    for fold, (train_idx, val_idx) in enumerate(kf.split(X_train)):
        X_train_fold = X_train.iloc[train_idx]
        X_val_fold = X_train.iloc[val_idx]
        y_train_fold = y_train.iloc[train_idx]
        y_val_fold = y_train.iloc[val_idx]
        
        fold_model = SageMakerEnsembleRegressor()
        fold_model.fit(X_train_fold, y_train_fold)
        
        y_val_pred = fold_model.predict(X_val_fold)
        
        fold_r2_scores = []
        for i in range(y_val_fold.shape[1]):
            if y_val_fold.iloc[:, i].var() > 0:
                r2 = r2_score(y_val_fold.iloc[:, i], y_val_pred[:, i])
                fold_r2_scores.append(max(r2, -1))
            else:
                fold_r2_scores.append(0)
        
        avg_r2 = np.mean(fold_r2_scores)
        cv_scores.append(avg_r2)
        logger.info(f"Fold {fold + 1}: Average R² = {avg_r2:.4f}")
    
    cv_mean = np.mean(cv_scores)
    cv_std = np.std(cv_scores)
    logger.info(f"Cross-validation: Mean R² = {cv_mean:.4f} ± {cv_std:.4f}")
    
    # Train final model
    logger.info("Training final model...")
    model.fit(X_train, y_train)
    
    # Make predictions
    y_pred = model.predict(X_test)
    
    return model, y_pred, cv_mean

def evaluate_model(y_test, y_pred, price_columns):
    """Evaluate model performance"""
    logger.info("Evaluating model...")
    
    results = {}
    
    for i, col in enumerate(price_columns):
        y_true_col = y_test.iloc[:, i]
        y_pred_col = y_pred[:, i]
        
        mse = mean_squared_error(y_true_col, y_pred_col)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_true_col, y_pred_col)
        r2 = r2_score(y_true_col, y_pred_col)
        
        mape = np.mean(np.abs((y_true_col - y_pred_col) / np.maximum(y_true_col, 1))) * 100
        
        results[col] = {
            'MSE': mse,
            'RMSE': rmse,
            'MAE': mae,
            'R2': r2,
            'MAPE': mape,
            'samples': len(y_true_col)
        }
        
        logger.info(f"{col}: RMSE=${rmse:.2f}, MAE=${mae:.2f}, MAPE={mape:.1f}%, R²={r2:.4f}")
    
    overall_r2 = np.mean([results[col]['R2'] for col in price_columns])
    overall_mape = np.mean([results[col]['MAPE'] for col in price_columns])
    
    logger.info(f"Overall: Average R²={overall_r2:.4f}, Average MAPE={overall_mape:.1f}%")
    
    return results

def main():
    """Main training function"""
    parser = argparse.ArgumentParser()
    
    # SageMaker arguments
    parser.add_argument('--model-dir', type=str, default=os.environ.get('SM_MODEL_DIR', './model'))
    parser.add_argument('--train', type=str, default=os.environ.get('SM_CHANNEL_TRAIN', './data'))
    parser.add_argument('--output-data-dir', type=str, default=os.environ.get('SM_OUTPUT_DATA_DIR', './output'))
    
    args = parser.parse_args()
    
    logger.info("Starting SageMaker-compatible price prediction training...")
    
    # Load data
    df = load_cleaned_data(args.train)
    if df is None:
        raise ValueError("No data loaded")
    
    # Prepare features
    df_prepared, feature_cols, price_cols = prepare_features_for_training(df)
    
    # Split features and targets
    X = df_prepared[feature_cols]
    y = df_prepared[price_cols]
    
    logger.info(f"Features shape: {X.shape}")
    logger.info(f"Targets shape: {y.shape}")
    
    # Encode features
    X_encoded, encoders, scalers = encode_features(X, feature_cols, fit_encoders=True)
    
    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X_encoded, y, test_size=0.2, random_state=42
    )
    
    logger.info(f"Training set: {X_train.shape[0]} samples")
    logger.info(f"Test set: {X_test.shape[0]} samples")
    
    # Train model
    model, y_pred, cv_score = train_model_with_cv(X_train, y_train, X_test, y_test)
    
    # Evaluate
    results = evaluate_model(y_test, y_pred, price_cols)
    
    # Save model
    model_data = {
        'model': model,
        'encoders': encoders,
        'scalers': scalers,
        'feature_columns': feature_cols,
        'price_columns': price_cols,
        'cv_score': cv_score,
        'model_type': 'sagemaker_ensemble',
        'version': '2.0'
    }
    
    model_path = os.path.join(args.model_dir, 'adjusted_model.pkl')
    joblib.dump(model_data, model_path)
    
    logger.info(f"Model saved to {model_path}")
    logger.info("Training complete!")
    
    return model, encoders, scalers, feature_cols, price_cols

if __name__ == "__main__":
    main()