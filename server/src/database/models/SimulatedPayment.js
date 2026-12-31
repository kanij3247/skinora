import mongoose from 'mongoose';

/**
 * LOCAL PAYMENT SIMULATION ONLY (see routes/paymentSimulatorRoutes.js). Not real SSLCOMMERZ data.
 * One payment page opened in the simulator. Kept in the database so "Check payment" still works after a restart.
 * Holds no card numbers, PINs or store passwords.
 */
const simulatedPaymentSchema = new mongoose.Schema(
  {
    sessionKey: { type: String, required: true, unique: true },
    tranId: { type: String, required: true, index: true }, // the shop's transaction id
    amount: { type: String, required: true }, // "590.00", like SSLCOMMERZ
    productName: { type: String, default: '' },
    successUrl: { type: String, required: true },
    failUrl: { type: String, required: true },
    cancelUrl: { type: String, required: true },
    method: { type: String, default: '' },
    otpTries: { type: Number, default: 0 },
    status: { type: String, enum: ['PENDING', 'VALID', 'FAILED', 'CANCELLED'], default: 'PENDING' },
    valId: { type: String, default: '' },
    bankTranId: { type: String, default: '' },
    error: { type: String, default: '' },
    finishedAt: { type: Date },
    validatedAt: { type: Date } // first time the shop validated it (afterwards the answer is VALIDATED)
  },
  { timestamps: true }
);

export default mongoose.model('SimulatedPayment', simulatedPaymentSchema);
