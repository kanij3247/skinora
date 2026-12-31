import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
    name: { type: String, required: true },
    slug: { type: String, default: '' },
    image: { type: String, default: '' },
    variantId: { type: mongoose.Schema.Types.ObjectId },
    variantLabel: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    // The customer account that placed the order (orders from before customer accounts have none)
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    area: {
      type: String,
      enum: ['inside_dhaka', 'outside_dhaka'],
      required: true,
      default: 'inside_dhaka'
    },
    address: { type: String, required: true, trim: true },
    note: { type: String, trim: true, default: '' },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, default: 'Cash on Delivery' }, // or 'Online Payment'
    /**
     * Payment progress (separate from the delivery status below):
     *   Unpaid    — Cash on Delivery (collected by the courier). Older orders without this field are the same.
     *   Pending   — online payment started, not confirmed yet
     *   Paid      — online payment confirmed by SSLCOMMERZ's validation API
     *   Failed / Cancelled — online payment failed or the customer cancelled it
     */
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Pending', 'Paid', 'Failed', 'Cancelled'],
      default: 'Unpaid'
    },
    // Online payments only. Never holds card numbers or passwords — only the gateway's reference numbers.
    payment: {
      type: new mongoose.Schema(
        {
          provider: { type: String, default: 'sslcommerz' },
          mode: { type: String, enum: ['sandbox', 'live', 'simulation'], default: 'sandbox' }, // simulation = local demo, not SSLCOMMERZ
          tranId: { type: String, default: '' }, // our transaction id, sent to SSLCOMMERZ
          valId: { type: String, default: '' }, // SSLCOMMERZ validation id
          bankTranId: { type: String, default: '' },
          cardType: { type: String, default: '' }, // e.g. "BKASH-BKash", "VISA-Dutch Bangla"
          amount: { type: Number, min: 0, default: 0 },
          currency: { type: String, default: 'BDT' },
          paidAt: { type: Date },
          failedReason: { type: String, default: '' },
          note: { type: String, default: '' }
        },
        { _id: false }
      ),
      default: undefined
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending'
    },
    // Set when the customer cancelled the order in My Account (empty when the shop or a failed payment did it)
    cancelledBy: { type: String, enum: ['customer'] }
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
