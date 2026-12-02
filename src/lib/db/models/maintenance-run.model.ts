import mongoose, { Schema, Model } from "mongoose";

// Bir martalik texnik ishlar (masalan, berilmay qolgan coinlarni tiklash): kalit bo'yicha faqat bir marta bajariladi —
// ikki server nusxasi bir vaqtda ishga tushsa ham (unique indeks).
export interface IMaintenanceRun {
  key: string;
  at: Date;
  result?: unknown;
}

const MaintenanceRunSchema = new Schema<IMaintenanceRun>({
  key: { type: String, required: true, unique: true },
  at: { type: Date, required: true },
  result: { type: Schema.Types.Mixed, default: null },
});

export const MaintenanceRun: Model<IMaintenanceRun> =
  mongoose.models.MaintenanceRun || mongoose.model<IMaintenanceRun>("MaintenanceRun", MaintenanceRunSchema);
