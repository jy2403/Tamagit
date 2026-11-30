export type User = {
  id: number;
  email: string | null;
  name: string | null;
  githubId: number | null;
  githubUsername: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  coins?: number;
  createdAt?: string;
};

export type Slot = 'HEAD' | 'BODY' | 'LEGS';

export type UnlockType = 'FREE' | 'PURCHASE' | 'LANGUAGE';

export type Vec3 = [number, number, number];

export type ItemTransform = {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
};

export type Asset = {
  id: number;
  name: string;
  kind: string;
  url: string;
  modelUrl?: string;
  mimeType?: string | null;
  size?: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type HungerAlert = { level: number; at: string };

export type Pet = {
  id: number;
  name: string;
  species: string;
  health: number;
  hunger: number;
  happiness: number;
  lifeBranch: string;
  imageUrl: string | null;
  bodyColor?: string | null;
  healthColor?: string | null;
  hungerColor?: string | null;
  happinessColor?: string | null;
  projectId: number;
  createdAt: string;
  updatedAt: string;
  items?: PetItem[];
  /** When hunger reaches the backend threshold (in the past if it's already hungry). */
  hungryAt?: string;
  /** Moment hunger crosses each reminder level, from mild (60) to urgent (10). */
  hungerAlerts?: HungerAlert[];
};

export type PetDetail = Pet & {
  project: {
    id: number;
    name: string;
    fullName: string | null;
    defaultBranch: string | null;
    ownerId: number;
  };
  items: PetItem[];
};

export type ProjectPet = {
  pet: (Pet & { items?: PetItem[] }) | null;
  project: {
    id: number;
    name: string;
    fullName: string | null;
    defaultBranch: string | null;
    ownerId: number;
  };
  hiddenByUser: boolean;
};

export type PetItem = {
  id: number;
  petId: number;
  itemId: number;
  quantity: number;
  equipped: boolean;
  createdAt: string;
  item: Item;
};

export type Notification = {
  id: number;
  userId: number;
  type: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type UserPets = {
  user: {
    id: number;
    name: string | null;
    githubUsername: string | null;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
  pets: {
    pet: Pet & { projectName: string; projectFullName: string | null; itemCount: number };
  }[];
};

export type Project = {
  id: number;
  githubRepoId: number;
  name: string;
  fullName: string | null;
  defaultBranch: string | null;
  mainLanguage: string | null;
  tools: string[];
  lastSyncedAt: string | null;
  pet: Pet | null;
};

export type Branch = {
  name: string;
  default?: boolean;
};

export type CommitAnalysis = {
  id: number;
  sha: string;
  message: string;
  author: string | null;
  date: string | null;
  commitUrl: string | null;
  branch: string | null;
  score: number;
  additions: number;
  deletions: number;
  coinsAwarded: number;
  coinsRecipientEmail: string | null;
  findings: string[];
  summary: string | null;
  fedAt: string | null;
};

export type AnalyzeResult = {
  analyzed: number;
  newCommits: number;
  applied: number;
  coinsAwarded: number;
  coinsAwardedToMe: number;
  coins: number | null;
  latest: {
    sha: string;
    branch: string;
    score: number;
    message: string;
    date: string | null;
    summary?: string | null;
  } | null;
};

export type Dish = {
  commitId: number;
  sha: string;
  message: string;
  summary: string | null;
  date: string | null;
  branch: string | null;
  score: number;
  additions: number;
  coinsAwarded: number;
  tier: 'small' | 'medium' | 'large';
  fed: boolean;
  food: {
    id: number;
    name: string;
    imageUrl: string | null;
    size: string;
    hungerRestore: number;
  } | null;
};

export type FeedResult = {
  pet: Pet;
  dish: {
    commitId: number;
    tier: 'small' | 'medium' | 'large';
    healed: { hungerRestore: number; health: number };
  };
};

export type Commit = {
  sha: string;
  message: string;
  author: string;
  date: string;
};

export type SyncResult = {
  synced: number;
  detail: {
    repo: string;
    status: 'ok' | 'error';
    tools?: string[];
    language?: string;
    error?: string;
  }[];
};

export type Item = {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  category: string | null;
  slot: Slot | null;
  assetId: number | null;
  asset?: Asset | null;
  modelUrl?: string | null;
  unlockType: UnlockType;
  requiredLanguage: string | null;
  transform: ItemTransform;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Food = {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  size: string;
  hungerRestore: number;
  createdAt: string;
  updatedAt: string;
};
