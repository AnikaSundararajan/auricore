# Auricore Platform API

## Transaction Endpoints

Hosted on AWS Lambda and AWS API Gateway. Written using FastAPI/SQLAlchemy and Postgres. Data is stored on Supabase. You can see the endpoint [here](https://cp9g0nxtp3.execute-api.us-east-2.amazonaws.com/dev/health).

[Here](https://cp9g0nxtp3.execute-api.us-east-2.amazonaws.com/dev/transaction?business_id=1234567890123456789012345678901234567890) is an example of a transaction endpoint.

-   `GET /transaction`: Gets all transaction by `business_id`, with optional query parameters for filtering and pagination.
-   `POST /transaction`: Creates a new transaction. Requires a JSON body with the fields `business_id`, `product_id`, `price_amount`, `condition`, and `transaction_type`. Optional fields like `size`, `box_papers`, and `color` can also be specified.
-   `PUT /transaction/{transaction_id}`: Updates an existing transaction by ID. Requires a JSON body with the fields to update.
-   `DELETE /transaction/{transaction_id}`: Deletes a transaction by ID.

Every new transaction is created with an ID in the form of tx\_{random string}, where the total string is 40 characters long.

## Product Endpoints

### 1. **GET /products**
* **Purpose**: Get all products with pagination
* **Query Parameters**:
   * `limit` (optional): Number of items per page (default: 20, max: 100)
   * `cursor` (optional): Base64-encoded cursor for pagination
* **Response**: Enhanced paginated response with all products

### 2. **GET /products/search**
* **Purpose**: Search products with filters
* **Query Parameters**:
   * `search` (optional): Text search across brand, model, display_name, canonical_name
   * `brand` (optional): Exact brand match
   * `category` (optional): Filter by category (shoes, clothing, accessories, bags, watches, jewelry)
   * `gender` (optional): Filter by gender (men, women, unisex, kids)
   * `collaborator` (optional): Filter by collaborator (contains match)
   * `colorway` (optional): Filter by colorway (contains match)
   * `min_confidence` (optional): Minimum AI confidence score
   * `limit` (optional): Number of items per page (default: 20, max: 100)
   * `cursor` (optional): Base64-encoded cursor for pagination
   * `sort` (optional): Sort field (updated_at, created_at, ai_confidence, serp_confidence, brand, model, display_name)
   * `order` (optional): Sort order (asc, desc - default: desc)
* **Response**: Enhanced paginated response with filtered/sorted products
* **Note**: Requires at least one search parameter

### 3. **GET /products/{product_id}**
* **Purpose**: Get a single product by product_id
* **Path Parameters**:
   * `product_id`: 16-character hex string
* **Response**: Single product object

### 4. **GET /products/slug/{slug}**
* **Purpose**: Get a single product by slug
* **Path Parameters**:
   * `slug`: URL-friendly product identifier
* **Response**: Single product object

### 5. **OPTIONS** (any path)
* **Purpose**: Handle CORS preflight requests
* **Response**: CORS headers

### Example Usage
```
GET /products?limit=10&cursor=eyJ...
GET /products/search?search=nike&category=shoes&limit=20
GET /products/search?brand=Adidas&gender=men&sort=updated_at&order=desc
GET /products/abc123def4567890
GET /products/slug/nike-air-jordan-1-bred
```

## Development notes

The current deployment flow goes like this: running `lambda_package.sh` will create a zip file in the root directory called `lambda_package.zip`. This zip file is then uploaded to AWS Lambda using the AWS CLI.

The script creates a docker container with all the necessary dependencies installed on Linux x86_64 architecture, which is compatible with AWS Lambda. The container is built using the Dockerfile in the root directory. The zip file is then extracted. (Currently, the script's call to the AWS CLI uses `--profile laura`, but you can change it to your own profile or remove the `--profile` flag if you don't use named profiles.)

An environment variable `DATABASE_URL` is required to connect to the Postgres database on Supabase. This variable should be set in the AWS Lambda environment variables.
