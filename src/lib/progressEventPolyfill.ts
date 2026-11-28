type ProgressEventInitLike = {
  lengthComputable?: boolean;
  loaded?: number;
  total?: number;
};

class ProgressEventPolyfill {
  readonly type: string;
  readonly lengthComputable: boolean;
  readonly loaded: number;
  readonly total: number;

  constructor(type: string, init: ProgressEventInitLike = {}) {
    this.type = type;
    this.lengthComputable = init.lengthComputable ?? false;
    this.loaded = init.loaded ?? 0;
    this.total = init.total ?? 0;
  }
}

const globalScope = globalThis as typeof globalThis & { ProgressEvent?: unknown };

if (typeof globalScope.ProgressEvent === 'undefined') {
  globalScope.ProgressEvent = ProgressEventPolyfill as unknown as typeof ProgressEvent;
}

export {};
