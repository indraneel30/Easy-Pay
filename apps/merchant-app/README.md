# Easy Pay Business - Merchant App

A comprehensive business management platform for merchants to accept digital payments, manage products, and track business analytics.

## Features

### 🏪 **Business Management**
- **Business Registration**: Complete business profile setup
- **Multi-Category Support**: Restaurants, retail, services, and custom businesses
- **Business Dashboard**: Real-time analytics and insights

### 💰 **Payment Processing**
- **QR Code Generation**: Create payment QR codes for products
- **Transaction Fees**: 2.5% platform fee with 97.5% merchant payout
- **Instant Payments**: Real-time payment processing
- **Payment History**: Complete transaction tracking

### 📱 **Product Management**
- **Product Catalog**: Add, edit, and manage products
- **QR Code Generation**: Automatic QR code creation for each product
- **Category Management**: Organize products by business type
- **Inventory Control**: Activate/deactivate products

### 📊 **Business Analytics**
- **Revenue Tracking**: Total earnings and daily revenue
- **Transaction Analytics**: Payment history and customer insights
- **Platform Fee Tracking**: Transparent fee breakdown
- **Business Performance**: Growth metrics and trends

## Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **Authentication**: NextAuth.js with JWT
- **Database**: PostgreSQL with Prisma ORM
- **QR Codes**: qrcode.react
- **Security**: bcryptjs for password hashing

## Setup Instructions

### 1. **Environment Variables**
Create a `.env.local` file in the merchant app directory:

```env
# Database
DATABASE_URL="your_postgresql_connection_string"

# NextAuth
NEXTAUTH_SECRET="your-super-secret-jwt-key-here"
NEXTAUTH_URL="http://localhost:3001"
```

### 2. **Install Dependencies**
```bash
cd apps/merchant-app
npm install
```

### 3. **Database Setup**
Make sure your database schema is up to date:
```bash
cd packages/db
npx prisma generate
npx prisma migrate deploy
```

### 4. **Run Development Server**
```bash
npm run dev
```

The merchant app will be available at `http://localhost:3001`

## Business Flow

### **Registration Process**
1. Business owner registers with business details
2. System creates merchant account and wallet
3. Merchant can immediately start creating products

### **Product Management**
1. Merchant creates products with names, prices, and descriptions
2. System generates unique QR codes for each product
3. Products can be activated/deactivated as needed

### **Payment Processing**
1. Customer scans product QR code
2. Customer confirms payment amount
3. System processes payment with 2.5% platform fee
4. Merchant receives 97.5% of payment amount
5. Transaction is recorded and analytics updated

### **Business Analytics**
1. Real-time dashboard shows earnings and transactions
2. Detailed transaction history with customer information
3. Platform fee transparency and business insights

## API Endpoints

### **Authentication**
- `POST /api/auth/[...nextauth]` - NextAuth configuration

### **Business Management**
- `POST /api/merchant/register` - Business registration
- `GET /api/merchant/stats?phone={phone}` - Business analytics

### **Product Management**
- `GET /api/merchant/products?phone={phone}` - List products
- `POST /api/merchant/products` - Create product
- `PATCH /api/merchant/products/{id}` - Update product
- `DELETE /api/merchant/products/{id}` - Delete product

### **Payment Processing**
- `POST /api/merchant/payment` - Process customer payment

### **Transaction History**
- `GET /api/merchant/transactions?phone={phone}` - Transaction list

## Business Categories Supported

- **Restaurants**: Food delivery, dine-in, catering services
- **Retail**: Physical stores, online shops, marketplaces
- **Services**: Professional services, consulting, maintenance
- **Custom**: Any other business type with custom categorization

## Security Features

- **Password Hashing**: bcryptjs with salt rounds
- **JWT Authentication**: Secure session management
- **Input Validation**: Comprehensive data validation
- **SQL Injection Protection**: Prisma ORM with parameterized queries
- **Transaction Security**: Atomic database operations

## Transaction Fee Structure

- **Platform Fee**: 2.5% of transaction amount
- **Merchant Payout**: 97.5% of transaction amount
- **Example**: ₹100 payment → Merchant gets ₹97.50, Platform gets ₹2.50

## Development Notes

- **Monorepo Structure**: Part of the Easy Pay platform
- **Shared Database**: Uses the same database as the user app
- **Responsive Design**: Mobile-first approach for business use
- **Type Safety**: Full TypeScript implementation
- **Error Handling**: Comprehensive error handling and user feedback

## Support

For technical support or business inquiries, please contact the Easy Pay team.

---

**Easy Pay Business** - Empowering businesses with digital payments since 2024.
