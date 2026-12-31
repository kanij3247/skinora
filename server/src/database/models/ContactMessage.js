import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: 'Routine Inquiry' },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['New', 'Resolved'], default: 'New' }
  },
  { timestamps: true }
);

export default mongoose.model('ContactMessage', contactMessageSchema);
