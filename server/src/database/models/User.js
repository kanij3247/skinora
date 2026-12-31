import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * One collection ("users") for two kinds of accounts:
 *   - role "admin"    → shop staff (Admin Dashboard). Created by sampleData.js on the first start.
 *   - role "customer" → shoppers who register on the website (/register).
 * Admin accounts have no phone and no cart. Passwords are stored only as bcrypt hashes.
 */

/** One line of a customer's saved shopping bag (prices are NOT stored — they always come from the database). */
const cartItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    variantLabel: { type: String, trim: true, default: '' },
    quantity: { type: Number, min: 1, max: 99, default: 1 }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'customer'], default: 'customer' },
    // customers only — Bangladesh mobile number saved as 01XXXXXXXXX (unique when present)
    phone: { type: String, trim: true, unique: true, sparse: true },
    // customers only — the saved shopping bag
    cart: { type: [cartItemSchema], default: undefined }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

export default mongoose.model('User', userSchema);
