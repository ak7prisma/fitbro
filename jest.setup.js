jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-sqlite/kv-store', () => {
  const values = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key) => (values.has(key) ? values.get(key) : null)),
      setItem: jest.fn(async (key, value) => {
        values.set(key, value);
      }),
      removeItem: jest.fn(async (key) => {
        values.delete(key);
      }),
    },
  };
});

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('react-native-health-connect', () => ({
  SdkAvailabilityStatus: {
    SDK_UNAVAILABLE: 1,
    SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2,
    SDK_AVAILABLE: 3,
  },
  getSdkStatus: jest.fn(async () => 1),
  initialize: jest.fn(async () => false),
  getGrantedPermissions: jest.fn(async () => []),
  requestPermission: jest.fn(async () => []),
  readRecords: jest.fn(async () => ({ records: [] })),
  openHealthConnectSettings: jest.fn(),
}));

jest.mock('@powersync/react-native', () => {
  class MockTable {
    constructor(columns) {
      this.columns = columns;
    }
  }
  class MockSchema {
    constructor(tables) {
      this.tables = tables;
    }
  }
  class MockPowerSyncDatabase {
    async init() {}
    async connect() {}
    async execute() {}
    async get() {
      return null;
    }
    async getCrudBatch() {
      return null;
    }
  }
  return {
    PowerSyncDatabase: MockPowerSyncDatabase,
    AbstractPowerSyncDatabase: class {},
    Schema: MockSchema,
    Table: MockTable,
    column: {
      text: 'text',
      integer: 'integer',
      real: 'real',
    },
  };
});
