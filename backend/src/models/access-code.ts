import { Schema, model, type Types } from "mongoose";

export interface AccessCodeDoc {
  _id: Types.ObjectId;
  codeHash: string;
  user: Types.ObjectId;
  course: Types.ObjectId;
  createdBy: Types.ObjectId;
  redeemedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const accessCodeSchema = new Schema<AccessCodeDoc>(
  {
    codeHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    redeemedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const AccessCode = model<AccessCodeDoc>("AccessCode", accessCodeSchema);
