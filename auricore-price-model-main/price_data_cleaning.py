import json
import pandas as pd
from pathlib import Path

def parse_dynamodb_item(item):
    """
    Parse a DynamoDB item format to flat dictionary
    """
    parsed = {}
    item_data = item.get('Item', item)  # Handle both formats
    
    for key, value_dict in item_data.items():
        if isinstance(value_dict, dict):
            if 'S' in value_dict:  # String
                parsed[key] = value_dict['S']
            elif 'N' in value_dict:  # Number
                parsed[key] = float(value_dict['N'])
            elif 'BOOL' in value_dict:  # Boolean
                parsed[key] = value_dict['BOOL']
            elif 'L' in value_dict:  # List
                parsed[key] = value_dict['L']
            elif 'M' in value_dict:  # Map
                parsed[key] = value_dict['M']
            else:
                parsed[key] = value_dict
        else:
            parsed[key] = value_dict
    
    return parsed

def load_dynamodb_json(filepath):
    """
    Load DynamoDB JSON file (either single object or JSONL format)
    """
    items = []
    
    with open(filepath, 'r') as f:
        content = f.read().strip()
        
        # Try to parse as single JSON object first
        try:
            data = json.loads(content)
            if isinstance(data, list):
                items = data
            else:
                items = [data]
        except json.JSONDecodeError:
            # If that fails, try parsing as JSONL (line-by-line JSON)
            for line in content.split('\n'):
                if line.strip():
                    try:
                        items.append(json.loads(line))
                    except json.JSONDecodeError as e:
                        print(f"Warning: Could not parse line: {line[:100]}...")
                        continue
    
    # Parse each DynamoDB item
    parsed_items = [parse_dynamodb_item(item) for item in items]
    return pd.DataFrame(parsed_items)

def analyze_json_file(filepath):
    """
    Analyze a single JSON file for products with all -1 price values
    """
    print(f"\n--- Analyzing {filepath} ---")
    
    try:
        df = load_dynamodb_json(filepath)
    except Exception as e:
        print(f"Error loading {filepath}: {e}")
        return pd.DataFrame(), 0
    
    print(f"Total products in file: {len(df)}")
    
    # Check if price columns exist
    price_columns = ['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']
    missing_columns = [col for col in price_columns if col not in df.columns]
    
    if missing_columns:
        print(f"Warning: Missing price columns: {missing_columns}")
        return df, 0
    
    # Find products with all -1 prices
    all_negative_mask = (df[price_columns] == -1).all(axis=1)
    products_with_all_negative = df[all_negative_mask]
    
    print(f"Products with all -1 prices: {len(products_with_all_negative)}")
    print(f"Percentage with all -1 prices: {len(products_with_all_negative)/len(df)*100:.2f}%")
    
    # Show some examples if they exist
    if len(products_with_all_negative) > 0:
        print("\nSample products with all -1 prices:")
        sample_cols = ['brand', 'model', 'category'] + price_columns
        available_cols = [col for col in sample_cols if col in df.columns]
        print(products_with_all_negative[available_cols].head())
    
    return df, len(products_with_all_negative)

def clean_data(df):
    """
    Remove products with all -1 price values and convert remaining -1 values to NaN
    """
    price_columns = ['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']
    
    # Check if all price columns exist
    if all(col in df.columns for col in price_columns):
        # Remove products with all -1 prices
        all_negative_mask = (df[price_columns] == -1).all(axis=1)
        cleaned_df = df[~all_negative_mask].copy()
        removed_count = len(df) - len(cleaned_df)
        
        print(f"Removed {removed_count} products with all -1 prices")
        
        # Convert remaining -1 values to NaN in price columns
        remaining_negative_count = 0
        for col in price_columns:
            negative_mask = cleaned_df[col] == -1
            remaining_negative_count += negative_mask.sum()
            cleaned_df.loc[negative_mask, col] = pd.NA
        
        print(f"Converted {remaining_negative_count} remaining -1 values to NaN")
        print(f"Remaining products: {len(cleaned_df)}")
        
        return cleaned_df
    else:
        print("Cannot clean data - missing price columns")
        return df

def main():
    # List your JSON files here
    json_files = [
        'data/4qgcbl6hee3vzhqlqflprsxdaa.json',  # Replace with your actual filenames
        'data/7pqu4s76k44j3fru3lfpmgbl3a.json',
        'data/522upjjcby6nlpgc6qnnzrnnc4.json',
        'data/hd242yxenq7vfms76y3zqf5vqi.json'
    ]
    
    total_products = 0
    total_with_all_negative = 0
    cleaned_dataframes = []
    
    print("=== ANALYSIS PHASE ===")
    
    # Analyze each file
    for filepath in json_files:
        if Path(filepath).exists():
            df, negative_count = analyze_json_file(filepath)
            total_products += len(df)
            total_with_all_negative += negative_count
            cleaned_dataframes.append((filepath, df))
        else:
            print(f"Warning: File {filepath} not found!")
    
    print(f"\n=== SUMMARY ===")
    print(f"Total products across all files: {total_products}")
    print(f"Total products with all -1 prices: {total_with_all_negative}")
    print(f"Percentage with all -1 prices: {total_with_all_negative/total_products*100:.2f}%")
    
    # Ask user if they want to clean the data
    if total_with_all_negative > 0:
        print(f"\n=== CLEANING PHASE ===")
        clean_choice = input(f"\nFound {total_with_all_negative} products with all -1 prices. Clean the data? (y/n): ")
        
        if clean_choice.lower() == 'y':
            for filepath, df in cleaned_dataframes:
                print(f"\nCleaning {filepath}...")
                cleaned_df = clean_data(df)
                
                # Save cleaned data in DynamoDB format
                output_filename = f"cleaned_{Path(filepath).stem}.json"
                
                # Convert back to DynamoDB format for consistency
                dynamodb_items = []
                for _, row in cleaned_df.iterrows():
                    item = {"Item": {}}
                    for col, val in row.items():
                        # Handle NaN values more carefully - skip them entirely
                        if pd.api.types.is_scalar(val) and pd.isna(val):
                            # Don't include NaN values in DynamoDB format (they become null/missing)
                            continue
                        elif isinstance(val, str):
                            item["Item"][col] = {"S": val}
                        elif isinstance(val, (int, float)) and not pd.isna(val):
                            item["Item"][col] = {"N": str(val)}
                        elif isinstance(val, bool):
                            item["Item"][col] = {"BOOL": val}
                        elif isinstance(val, list):
                            item["Item"][col] = {"L": val}
                        elif isinstance(val, dict):
                            item["Item"][col] = {"M": val}
                        elif val is not None:
                            item["Item"][col] = {"S": str(val)}
                    dynamodb_items.append(item)
                
                # Save as JSONL format (one JSON object per line)
                with open(output_filename, 'w') as f:
                    for item in dynamodb_items:
                        f.write(json.dumps(item) + '\n')
                        
                print(f"Saved cleaned data to: {output_filename}")
                print(f"Format: JSONL with DynamoDB structure")
            
            print("\n=== READY FOR TRAINING ===")
            print("Your data has been cleaned and is ready for the ML pipeline!")
            print("You can now proceed with:")
            print("1. Loading the cleaned JSON files")
            print("2. Feature selection and encoding")
            print("3. Train/test split")
            print("4. Model training")
    else:
        print("\nGreat! No products with all -1 prices found. Your data is already clean!")

if __name__ == "__main__":
    main()

# Additional helper functions for your ML pipeline
def prepare_for_training(cleaned_json_files):
    """
    Combine cleaned JSON files and prepare for ML training
    """
    print("\n=== PREPARING FOR TRAINING ===")
    
    # Combine all cleaned files
    all_dataframes = []
    for filepath in cleaned_json_files:
        try:
            df = load_dynamodb_json(filepath)
            all_dataframes.append(df)
        except Exception as e:
            print(f"Error loading {filepath}: {e}")
            continue
    
    # Combine all DataFrames
    if all_dataframes:
        df = pd.concat(all_dataframes, ignore_index=True)
    else:
        print("No data loaded!")
        return pd.DataFrame()
    
    print(f"Combined dataset size: {len(df)} products")
    
    # Check for required columns
    required_feature_cols = ['brand', 'model', 'category']
    price_cols = ['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']
    
    missing_features = [col for col in required_feature_cols if col not in df.columns]
    missing_prices = [col for col in price_cols if col not in df.columns]
    
    if missing_features:
        print(f"Warning: Missing feature columns: {missing_features}")
    if missing_prices:
        print(f"Warning: Missing price columns: {missing_prices}")
    
    # Calculate price_count (number of non-negative prices)
    if all(col in df.columns for col in price_cols):
        df['price_count'] = (df[price_cols] != -1).sum(axis=1)
        print(f"Added price_count column (range: {df['price_count'].min()}-{df['price_count'].max()})")
    
    return df

# Example usage for the training pipeline:
"""
# After running the main cleaning script:
cleaned_files = ['cleaned_file1.json', 'cleaned_file2.json', 'cleaned_file3.json', 'cleaned_file4.json']
df = prepare_for_training(cleaned_files)

# Now proceed with your ML pipeline
features = df[['brand', 'model', 'category', 'price_count']]
targets = df[['excellent_price', 'fair_price', 'good_price', 'like_new_price', 'new_price']]

# One-hot encode categorical features
features = pd.get_dummies(features)

# Train/test split
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(features, targets, test_size=0.2, random_state=42)
"""