sudo docker build -t my-fastapi-lambda .

# Extract container to the zip file
sudo docker create --name temp-container my-fastapi-lambda
sudo docker cp temp-container:/output/lambda_package.zip ./lambda_package.zip
sudo docker rm temp-container

aws lambda update-function-code --zip-file fileb://lambda_package.zip --function-name platform-api --region us-east-2 --profile laura
