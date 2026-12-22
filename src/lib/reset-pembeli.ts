export const pesanPermintaanReset = "Jika email terdaftar, tautan reset akan dikirim. Periksa kotak masuk dan folder spam.";

export type HasilPermintaanReset = { emailGalat?: string; selesai?: true };
export type HasilResetSandi = { pesan?: string; sandi?: string; konfirmasi?: string; ok?: true };
