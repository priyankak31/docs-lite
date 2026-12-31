import mongoose from 'mongoose';

const { Schema } = mongoose;

export const User = mongoose.model('User', new Schema({ _id: String, name: String, email: String }));

const documentSchema = new Schema(
  {
    title: { type: String, required: true },
    // HTML, always passed through cleanHtml() before it is stored.
    content: { type: String, default: '' },
    ownerId: { type: String, required: true, index: true },
    sharedWith: [
      { _id: false, userId: String, role: { type: String, enum: ['viewer', 'editor'] } },
    ],
    // Incremented on every title/content save; used to detect conflicting edits.
    rev: { type: Number, default: 1 },
  },
  { timestamps: true },
);
documentSchema.index({ 'sharedWith.userId': 1 });

export const Document = mongoose.model('Document', documentSchema);
