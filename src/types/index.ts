export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
}

export interface Survey {
  total_responses: number;
  question_stats: never[];
  id: number;
  judul: string;
  deskripsi: string;
  pembuat: User;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  status: 'active' | 'closed';
  created_at: string;
  updated_at: string;
  total_votes: number;
  setuju_count: number;
  tidak_setuju_count: number;
  user_has_voted: boolean;
}

export interface Vote {
  id: number;
  survey: number;
  user: User;
  pilihan: boolean;
  created_at: string;
}

export interface Saran {
  id: number;
  survey: number;
  user: User;
  isi_saran: string;
  created_at: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  password2: string;
  first_name: string;
  last_name: string;
}

export interface AIAnalysisResponse {
  survey: string;
  statistics: {
    total_votes: number;
    setuju: number;
    tidak_setuju: number;
    persentase_setuju: number;
  };
  ai_analysis: string;
}