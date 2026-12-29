export type MovieTab = 'showing' | 'comingSoon' | 'imax';

export interface MovieSummary {
  id: string;
  name: string;
  slug: string;
  age: string;
  rate: number;
  imagePortrait: string;
  trailer: string;
  startDate: string;
  status: 'showing' | 'comingSoon';
  isImax?: boolean;
}

export type Movie = MovieSummary;

export interface MoviePerson {
  name: string;
  avatar: string;
}

export interface MovieDetail extends MovieSummary {
  duration: number;
  imageLandscape: string;
  totalVotes: number;
  description: string;
  country: string;
  producers: string[];
  directors: MoviePerson[];
  actors: MoviePerson[];
  categories: string[];
}
