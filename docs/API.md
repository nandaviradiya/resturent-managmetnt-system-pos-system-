# API Documentation - POS System

Base URL: `http://localhost:3001/api`

## Authentication

All endpoints except `/auth/login` require a JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

### POST /auth/login

Login and receive JWT token.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "admin-001",
      "username": "admin",
      "role": "admin",
      "full_name": "System Administrator"
    }
  }
}
```

### GET /auth/verify

Verify current token and get user info.

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "admin-001",
      "username": "admin",
      "role": "admin",
      "full_name": "System Administrator"
    }
  }
}
```

## Restaurant Module

### GET /restaurant/tables

Get all restaurant tables.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "table-001",
      "table_number": "T1",
      "capacity": 4,
      "status": "available",
      "current_order_id": null,
      "x_position": 50,
      "y_position": 50
    }
  ]
}
```

### POST /restaurant/tables/:id/open

Open a table and create new order.

**Request:**
```json
{
  "guests": 2
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "table-001",
    "status": "occupied",
    "current_order_id": "order-123"
  }
}
```

### POST /restaurant/orders/:orderId/items

Add item to order.

**Request:**
```json
{
  "product_id": "prod-001",
  "quantity": 2,
  "notes": "No onions"
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "item-001",
      "product_name": "Margherita Pizza",
      "quantity": 2,
      "unit_price": 12.99,
      "subtotal": 25.98
    }
  ]
}
```

### POST /restaurant/tables/:id/close

Close table and process payment.

**Request:**
```json
{
  "payment_method": "cash",
  "amount": 28.58
}
```

**Response:**
```json
{
  "success": true,
  "message": "Table closed successfully"
}
```

## Retail Module

### GET /retail/products/search?query=pizza

Search products by name, SKU, or barcode.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-001",
      "name": "Margherita Pizza",
      "sku": "PIZZA-001",
      "barcode": "1234567890001",
      "price": 12.99,
      "stock_quantity": 100
    }
  ]
}
```

### GET /retail/products/barcode/:barcode

Get product by barcode.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prod-001",
    "name": "Margherita Pizza",
    "price": 12.99,
    "stock_quantity": 100
  }
}
```

### POST /retail/checkout

Process retail checkout.

**Request:**
```json
{
  "items": [
    {
      "product_id": "prod-005",
      "quantity": 2
    }
  ],
  "payment_method": "card"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "order-456",
    "order_number": "RT-1706198400000",
    "subtotal": 6.98,
    "tax": 0.70,
    "total": 7.68,
    "items": [...]
  }
}
```

## Inventory Module

### GET /inventory/products

Get all products with stock levels.

**Query Parameters:**
- `low_stock=true` - Filter low stock items only

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-001",
      "name": "Margherita Pizza",
      "sku": "PIZZA-001",
      "stock_quantity": 100,
      "reorder_level": 10,
      "price": 12.99
    }
  ]
}
```

### POST /inventory/products/:id/adjust

Adjust product stock.

**Request:**
```json
{
  "type": "in",
  "quantity": 50,
  "reason": "Received shipment"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prod-001",
    "stock_quantity": 150
  }
}
```

## Reports Module

### GET /reports/sales

Generate sales report.

**Query Parameters:**
- `start_date` - Start date (YYYY-MM-DD)
- `end_date` - End date (YYYY-MM-DD)
- `type` - Order type (restaurant/retail)

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_orders": 25,
      "total_sales": 543.75,
      "restaurant_sales": 324.50,
      "retail_sales": 219.25
    },
    "payment_breakdown": [
      {
        "method": "cash",
        "count": 15,
        "total": 320.00
      }
    ],
    "top_products": [
      {
        "product_name": "Margherita Pizza",
        "quantity_sold": 12,
        "revenue": 155.88
      }
    ]
  }
}
```

### GET /reports/inventory

Generate inventory report.

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_products": 8,
      "total_cost_value": 450.00,
      "total_retail_value": 1200.00
    },
    "low_stock_items": [
      {
        "name": "Fresh Tomatoes",
        "stock_quantity": 5,
        "reorder_level": 10
      }
    ]
  }
}
```

### GET /reports/export/:type

Export report as CSV.

**Parameters:**
- `type` - Report type (sales/inventory)

**Query Parameters:**
- `start_date` - Start date
- `end_date` - End date

**Response:** CSV file download

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error
