# Multi-stage build to create zip file
FROM --platform=linux/amd64 public.ecr.aws/lambda/python:3.12 as builder

# Install system dependencies (minimal set)
RUN microdnf update -y && \
    microdnf install -y gcc zip && \
    microdnf clean all

WORKDIR /build

# Copy requirements
COPY requirements.txt .

# Install dependencies to a directory (like your script)
RUN pip install --upgrade pip && \
    pip install -r requirements.txt --target ./dependencies

# Copy application code
COPY api/ ./api/
COPY schemas/ ./schemas/
COPY models/ ./models/
COPY config/ ./config/
COPY utils/ ./utils/
COPY main.py ./

# Create zip file exactly like your script
RUN cd dependencies && \
    zip -r ../lambda_package.zip * -q && \
    cd .. && \
    zip -r lambda_package.zip api/ schemas/ models/ config/ utils/ main.py -q

# Final stage - just to extract the zip
FROM alpine:latest
WORKDIR /output
COPY --from=builder /build/lambda_package.zip .
CMD ["cp", "lambda_package.zip", "/output/"]