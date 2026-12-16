export type Book = {
  id: string;
  title: string;
  titleBn: string;
  subject: string;
  grade: string;
  level: string;
  language: string;
  year: number;
  description: string;
  cover: string;
  driveId: string;
  sourceUrl: string;
  downloads: number;
  position: number;
};

export type Reader = { id: string; name: string; email: string };
export type Progress = { bookId: string; page: number; updatedAt: string };
