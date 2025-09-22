
## Base URL
http://localhost:5000

## 1. Authentication Endpoints (`/users`)

### POST /users/signin - User Login
**URL:** `http://localhost:5000/users/signin`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}

**Response:**
```json
{
  "result": {
    "email": "user@example.com",
    "name": "User Name",
    "_id": "user_id"
  },
  "userProfile": {...},
  "token": "jwt_token_here"
}
```

### POST /users/signup - User Registration
**URL:** `http://localhost:5000/users/signup`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:**
```json

{
  "email": "user@example.com",
  "password": "password123",
  "confirmPassword": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "bio": "Optional bio"
}
```
**Response:**
```json
{
  "result": {
    "email": "user@example.com",
    "name": "John Doe",
    "_id": "user_id"
  },
  "userProfile": null,
  "token": "jwt_token_here"
}
```

### POST /users/forgot - Forgot Password
**URL:** `http://localhost:5000/users/forgot`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:**
```json
{
  "email": "user@example.com"
}
```
**Response:**
```json
{
  "message": "check your email"
}
```

### POST /users/reset - Reset Password
**URL:** `http://localhost:5000/users/reset`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:**
```json
{
  "password": "newpassword123",
  "token": "reset_token_from_email"
}
```
**Response:**
```json
{
  "message": "password updated success"
}
```

---

## 2. Invoice Endpoints (`/invoices`)

### GET /invoices - Get All Invoices for User
**URL:** `http://localhost:5000/invoices`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### GET /invoices/:id - Get Specific Invoice
**URL:** `http://localhost:5000/invoices/123`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### POST /invoices - Create New Invoice
**URL:** `http://localhost:5000/invoices`  
**Method:** POST  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "clientId": "client_id",
  "items": [
    {
      "description": "Service description",
      "quantity": 1,
      "rate": 100,
      "amount": 100
    }
  ],
  "subtotal": 100,
  "tax": 10,
  "total": 110,
  "dueDate": "2024-01-15",
  "status": "pending"
}
```

### PATCH /invoices/:id - Update Invoice
**URL:** `http://localhost:5000/invoices/123`  
**Method:** PATCH  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "status": "paid",
  "total": 120
}
```

### DELETE /invoices/:id - Delete Invoice
**URL:** `http://localhost:5000/invoices/123`  
**Method:** DELETE  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### GET /invoices/count - Get Invoice Count
**URL:** `http://localhost:5000/invoices/count`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

---

## 3. Client Endpoints (`/clients`)

### GET /clients - Get All Clients
**URL:** `http://localhost:5000/clients`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### GET /clients/user - Get Clients by User
**URL:** `http://localhost:5000/clients/user`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### POST /clients - Create New Client
**URL:** `http://localhost:5000/clients`  
**Method:** POST  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "name": "Client Name",
  "email": "client@example.com",
  "phone": "1234567890",
  "address": "Client Address",
  "city": "City",
  "state": "State",
  "zipCode": "12345"
}
```

### PATCH /clients/:id - Update Client
**URL:** `http://localhost:5000/clients/123`  
**Method:** PATCH  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "name": "Updated Client Name",
  "email": "updated@example.com"
}
```

### DELETE /clients/:id - Delete Client
**URL:** `http://localhost:5000/clients/123`  
**Method:** DELETE  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

---

## 4. Profile Endpoints (`/profiles`)

### GET /profiles - Get Profiles by User
**URL:** `http://localhost:5000/profiles`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### GET /profiles/:id - Get Specific Profile
**URL:** `http://localhost:5000/profiles/123`  
**Method:** GET  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

### POST /profiles - Create Profile
**URL:** `http://localhost:5000/profiles`  
**Method:** POST  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "businessName": "My Business",
  "email": "business@example.com",
  "phone": "1234567890",
  "address": "Business Address",
  "city": "City",
  "state": "State",
  "zipCode": "12345",
  "website": "https://mybusiness.com"
}
```

### PATCH /profiles/:id - Update Profile
**URL:** `http://localhost:5000/profiles/123`  
**Method:** PATCH  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`  
**Body:**
```json
{
  "businessName": "Updated Business Name",
  "email": "updated@example.com"
}
```

### DELETE /profiles/:id - Delete Profile
**URL:** `http://localhost:5000/profiles/123`  
**Method:** DELETE  
**Headers:** 
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`

---

## 5. PDF/Email Endpoints

### POST /send-pdf - Send PDF Invoice via Email
**URL:** `http://localhost:5000/send-pdf`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:**
```json
{
  "email": "recipient@example.com",
  "company": {
    "businessName": "My Business",
    "email": "business@example.com",
    "name": "Business Name"
  }
}
```

### POST /create-pdf - Create PDF Invoice
**URL:** `http://localhost:5000/create-pdf`  
**Method:** POST  
**Headers:** `Content-Type: application/json`  
**Body:** (Invoice data)

### GET /fetch-pdf - Download PDF Invoice
**URL:** `http://localhost:5000/fetch-pdf`  
**Method:** GET  
**Response:** PDF file download

---

## 6. Server Status

### GET / - Server Status Check
**URL:** `http://localhost:5000/`  
**Method:** GET  
**Response:**
```
SERVER IS RUNNING
```

---

## Authentication Notes

1. **JWT Token:** Required for all endpoints except authentication endpoints
2. **Token Expiry:** 1 hour
3. **Header Format:** `Authorization: Bearer <jwt_token>`
4. **Content-Type:** `application/json` for all POST/PATCH requests

## Error Responses

### 400 Bad Request
```json
{
  "message": "Invalid credentials"
}
```

### 401 Unauthorized
```json
{
  "message": "Unauthorized"
}
```

### 404 Not Found
```json
{
  "message": "User doesn't exist"
}
```

### 500 Internal Server Error
```json
{
  "message": "Something went wrong"
}
```

---

## Postman Collection Setup

1. **Environment Variables:**
   - `base_url`: `http://localhost:5000`
   - `jwt_token`: (set after login)

2. **Pre-request Script for Token:**
   ```javascript
   // Set token from previous login response
   pm.environment.set("jwt_token", "your_token_here");
   ```

3. **Authorization Setup:**
   - Type: Bearer Token
   - Token: `{{jwt_token}}`

---

## Testing Flow

1. **Signup/Signin** → Get JWT token
2. **Set token in environment** → Use for all other requests
3. **Test CRUD operations** → Create, Read, Update, Delete
4. **Test PDF generation** → Create and send invoices


