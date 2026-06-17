import { supabase, isSupabaseConfigured } from './supabase';

const TABLE_MAPPINGS: Record<string, { table: string; columns: string[] }> = {
  users: {
    table: 'users',
    columns: ['id', 'name', 'role', 'pin', 'business_ids'],
  },
  businesses: {
    table: 'businesses',
    columns: ['id', 'name', 'owner_id', 'location', 'district', 'starting_capital', 'logo', 'metadata'],
  },
  products: {
    table: 'products',
    columns: ['id', 'business_id', 'name', 'category', 'quantity', 'buying_price', 'selling_price', 'min_stock', 'is_archived', 'metadata'],
  },
  transactions: {
    table: 'transactions', // overridden dynamically
    columns: ['id', 'business_id', 'user_id', 'type', 'sales', 'expenses', 'profit', 'payment_type', 'date', 'note', 'metadata'],
  },
  debts: {
    table: 'debts',
    columns: ['id', 'business_id', 'customer_name', 'amount', 'status', 'date', 'due_date', 'metadata'],
  },
  suppliers: {
    table: 'suppliers',
    columns: ['id', 'business_id', 'name', 'company_name', 'phone', 'email', 'address', 'is_active', 'metadata'],
  },
  customers: {
    table: 'customers',
    columns: ['id', 'business_id', 'name', 'phone', 'email', 'created_at', 'metadata'],
  },
  attendances: {
    table: 'attendances',
    columns: ['id', 'user_id', 'business_id', 'login_time', 'logout_time', 'status', 'total_sales', 'metadata'],
  },
  discrepancies: {
    table: 'discrepancies',
    columns: ['id', 'business_id', 'user_id', 'user_name', 'action', 'expected_amount', 'typed_amount', 'difference', 'reason', 'timestamp']
  },
  reminders: {
    table: 'reminders',
    columns: ['id', 'business_id', 'title', 'description', 'time', 'frequency', 'is_active', 'metadata'],
  },
  targets: {
    table: 'targets',
    columns: ['id', 'business_id', 'category', 'period', 'target_amount', 'metadata'],
  },
  discounts: {
    table: 'discounts',
    columns: ['id', 'business_id', 'name', 'type', 'value', 'is_active', 'metadata'],
  },
};

// Helper keys to map CamelCase to SnakeCase
const KEY_MAP: Record<string, string> = {
  ownerId: 'owner_id',
  startingCapital: 'starting_capital',
  businessId: 'business_id',
  buyingPrice: 'buying_price',
  sellingPrice: 'selling_price',
  minStock: 'min_stock',
  isArchived: 'is_archived',
  userId: 'user_id',
  paymentType: 'payment_type',
  customerName: 'customer_name',
  dueDate: 'due_date',
  companyName: 'company_name',
  isActive: 'is_active',
  createdAt: 'created_at',
  loginTime: 'login_time',
  logoutTime: 'logout_time',
  totalSales: 'total_sales',
  actionType: 'action_type',
  entityId: 'entity_id',
  targetAmount: 'target_amount',
  businessIds: 'business_ids',
  userName: 'user_name',
  expectedAmount: 'expected_amount',
  typedAmount: 'typed_amount'
};

const REVERSE_KEY_MAP = Object.entries(KEY_MAP).reduce((acc, [camel, snake]) => {
  acc[snake] = camel;
  return acc;
}, {} as Record<string, string>);

// Utility to convert client records to Supabase records
function toDbRecord(storeKey: string, record: any): any {
  const mapping = TABLE_MAPPINGS[storeKey];
  if (!mapping) return record;

  const dbRec: Record<string, any> = {};
  const metadata: Record<string, any> = {};

  Object.entries(record).forEach(([key, val]) => {
    const dbKey = KEY_MAP[key] || key;
    if (mapping.columns.includes(dbKey)) {
      dbRec[dbKey] = val;
    } else {
      metadata[key] = val;
    }
  });

  if (mapping.columns.includes('metadata')) {
    dbRec.metadata = metadata;
  }

  // Fallback map customer name for debts
  if (storeKey === 'debts' && !dbRec.customer_name && record.name) {
    dbRec.customer_name = record.name;
  }

  return dbRec;
}

// Utility to convert Supabase records back to store format
export function fromDbRecord(storeKey: string, dbRecord: any): any {
  const mapping = TABLE_MAPPINGS[storeKey];
  if (!mapping) return dbRecord;

  const record: Record<string, any> = {};

  // Extract from main columns
  Object.entries(dbRecord).forEach(([dbKey, val]) => {
    if (dbKey === 'metadata' && val) {
      try {
        const parsedVal = typeof val === 'string' ? JSON.parse(val) : val;
        if (typeof parsedVal === 'object' && parsedVal !== null) {
          Object.entries(parsedVal).forEach(([metaKey, metaVal]) => {
            record[metaKey] = metaVal;
          });
        }
      } catch (e) {
        // ignore parse error or fallback
      }
    } else if (dbKey !== 'metadata') {
      const camelKey = REVERSE_KEY_MAP[dbKey] || dbKey;
      record[camelKey] = val;
    }
  });

  // Keep business_ids field as json-parsed
  if (dbRecord.business_ids) {
    record.businessIds = Array.isArray(dbRecord.business_ids) 
      ? dbRecord.business_ids 
      : JSON.parse(dbRecord.business_ids || '[]');
  }

  // Ensure debts receive standard 'name' or 'customerName' mapping
  if (storeKey === 'debts') {
    record.customerName = dbRecord.customer_name;
    record.name = dbRecord.customer_name;
  }

  return record;
}

const targetTable = (type?: string) => {
  if (type === 'sale') return 'sales';
  if (type === 'expense') return 'expenses';
  if (type === 'return_inwards') return 'returns_inwards';
  if (type === 'return_outwards') return 'returns_outwards';
  return 'transactions';
};

/**
 * liveSyncUpsert
 * Performs background upsert to Supabase
 */
export async function liveSyncUpsert(storeKey: string, record: any): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const mapping = TABLE_MAPPINGS[storeKey];
  if (!mapping) return;

  let table = mapping.table;
  if (storeKey === 'transactions') {
    table = targetTable(record.type);
  }

  try {
    const dbRec = toDbRecord(storeKey, record);
    const { error } = await supabase.from(table).upsert(dbRec);
    if (error) {
      console.warn(`Supabase Sync Error [upsert ${table}]:`, error);
    }
  } catch (err) {
    console.warn(`Unexpected Supabase Sync Error [upsert ${table}]:`, err);
  }
}

/**
 * liveSyncDelete
 * Performs background deletion from Supabase
 */
export async function liveSyncDelete(storeKey: string, id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const mapping = TABLE_MAPPINGS[storeKey];
  if (!mapping) return;

  if (storeKey === 'transactions') {
    const txTables = ['sales', 'expenses', 'returns_inwards', 'returns_outwards'];
    for (const tbl of txTables) {
      Promise.resolve(supabase.from(tbl).delete().eq('id', id)).catch((err: any) => console.warn('liveSyncDelete unhandled err:', err)); 
    }
    return;
  }

  try {
    const { error } = await supabase.from(mapping.table).delete().eq('id', id);
    if (error) {
      console.warn(`Supabase Sync Error [delete ${mapping.table}]:`, error);
    }
  } catch (err) {
    console.warn(`Unexpected Supabase Sync Error [delete ${mapping.table}]:`, err);
  }
}

/**
 * liveSyncBulkUpsert
 * Performs a bulk upsert of records
 */
export async function liveSyncBulkUpsert(storeKey: string, records: any[]): Promise<void> {
  if (!isSupabaseConfigured() || !records || !records.length) return;

  const mapping = TABLE_MAPPINGS[storeKey];
  if (!mapping) return;

  if (storeKey === 'transactions') {
    const grouped: Record<string, any[]> = {
      sales: [],
      expenses: [],
      returns_inwards: [],
      returns_outwards: [],
      transactions: []
    };
    for (const r of records) {
      grouped[targetTable(r.type)].push(r);
    }
    for (const [tbl, recs] of Object.entries(grouped)) {
      if (!recs.length) continue;
      const dbRecs = recs.map(r => toDbRecord(storeKey, r));
      Promise.resolve(supabase.from(tbl).upsert(dbRecs)).then(({ error }) => {
        if (error) console.warn(`Bulk upsert error [${tbl}]:`, error);
      }).catch((err: any) => console.warn('liveSyncBulkUpsert unhandled err:', err));
    }
    return;
  }

  try {
    const dbRecs = records.map(r => toDbRecord(storeKey, r));
    const { error } = await supabase.from(mapping.table).upsert(dbRecs);
    if (error) {
      console.warn(`Supabase Sync Error [bulk upsert ${mapping.table}]:`, error);
    }
  } catch (err) {
    console.warn(`Unexpected Supabase Sync Error [bulk upsert ${mapping.table}]:`, err);
  }
}

/**
 * liveSyncSettingsUpsert
 * Saves app settings specifically
 */
export async function liveSyncSettingsUpsert(businessId: string, settings: any): Promise<void> {
  if (!isSupabaseConfigured() || !businessId) return;

  try {
    const { error } = await supabase.from('app_settings').upsert({
      business_id: businessId,
      settings_data: settings
    });
    if (error) {
      console.warn(`Supabase Settings Sync Error (app_settings):`, error);
    }
  } catch (err) {
    console.warn(`Unexpected Supabase Settings Sync Error:`, err);
  }
  
  // Also save settings into the businesses metadata as a completely robust fallback
  try {
    const { data: bData } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (bData) {
       let metadata = bData.metadata && typeof bData.metadata === 'object' ? { ...bData.metadata } : {};
       metadata.appSettings = settings;
       await supabase.from('businesses').update({ metadata }).eq('id', businessId);
    }
  } catch (e) {
    console.warn(`Settings fallback to business metadata error:`, e);
  }
}

/**
 * uploadBusinessLogo
 * Uploads a business logo to the public Supabase bucket "logos"
 */
export async function uploadBusinessLogo(businessId: string, file: File): Promise<string | null> {
  const fileToDataUrl = (f: File): Promise<string> => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(f);
  });

  if (!isSupabaseConfigured()) {
    return fileToDataUrl(file);
  }

  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${businessId}_logo_${Date.now()}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    // Upload core image file to storage
    const { error: uploadError } = await supabase.storage
      .from('logos')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      console.warn('Supabase Logo Upload failed (bucket might be missing). Falling back to Base64.', uploadError);
      return await fileToDataUrl(file);
    }

    // Get public URL
    const { data } = supabase.storage.from('logos').getPublicUrl(filePath);
    return data?.publicUrl || await fileToDataUrl(file);
  } catch (err) {
    console.warn('Unexpected Supabase Logo Upload Error:', err);
    return fileToDataUrl(file);
  }
}

/**
 * pullAllFromSupabase
 * Downloads and matches all records for specified business IDs and user ID
 */
export async function pullAllFromSupabase(businessIds: string[] = [], userId: string): Promise<any> {
  if (!isSupabaseConfigured()) return null;

  const rawBusinessIds = businessIds || [];
  const validBusinessIds: string[] = [];
  rawBusinessIds.forEach(id => {
    if (id) {
      const trimmed = id.trim();
      if (!validBusinessIds.includes(trimmed)) {
        validBusinessIds.push(trimmed);
      }
      const lower = trimmed.toLowerCase();
      if (!validBusinessIds.includes(lower)) {
        validBusinessIds.push(lower);
      }
      const upper = trimmed.toUpperCase();
      if (!validBusinessIds.includes(upper)) {
        validBusinessIds.push(upper);
      }
    }
  });

  const result: Record<string, any> = {};

  try {
    const promises: any[] = [];

    // 1. Fetch businesses matching our IDs
    const fetchBusinesses = supabase
      .from('businesses')
      .select('*')
      .in('id', validBusinessIds)
      .limit(10000)
      .then(({ data, error }) => {
        if (error) {
          console.warn("Supabase fetch businesses error:", error.message);
          return;
        }
        if (data) {
          result.businesses = data.map(r => fromDbRecord('businesses', r));
        }
      });
    promises.push(fetchBusinesses);

    // 2. Fetch all users associated with these businesses
    const fetchUsers = supabase
      .from('users')
      .select('*')
      .limit(10000)
      .then(({ data, error }) => {
        if (!error && data) {
          result.users = data.map(r => fromDbRecord('users', r));
        }
      });
    promises.push(fetchUsers);

    // 3. Keep business-specific relational data
    for (const [storeKey, mapping] of Object.entries(TABLE_MAPPINGS)) {
      if (storeKey === 'users' || storeKey === 'businesses' || storeKey === 'transactions') continue;

      const fetchRelational = supabase
        .from(mapping.table)
        .select('*')
        .in('business_id', validBusinessIds)
        .limit(10000)
        .then(({ data, error }) => {
          if (!error && data) {
            result[storeKey] = data.map(r => fromDbRecord(storeKey, r));
          }
        });
      promises.push(fetchRelational);
    }

    // 3.5 Pull transactions from the 4 distinct tables
    const txTables = [
      { type: 'sale', table: 'sales' },
      { type: 'expense', table: 'expenses' },
      { type: 'return_inwards', table: 'returns_inwards' },
      { type: 'return_outwards', table: 'returns_outwards' }
    ];

    const txResults: { type: string; data: any[] }[] = [];
    txTables.forEach((tx) => {
      const fetchTx = supabase
        .from(tx.table)
        .select('*')
        .in('business_id', validBusinessIds)
        .limit(10000)
        .then(({ data, error }) => {
          if (!error && data) {
            txResults.push({ type: tx.type, data });
          }
        });
      promises.push(fetchTx);
    });

    // 4. Load app settings for the primary business
    if (validBusinessIds.length > 0) {
      const fetchSettings = supabase
        .from('app_settings')
        .select('*')
        .in('business_id', validBusinessIds)
        .then(({ data, error }) => {
          if (!error && data && data.length > 0) {
            let bestSettings = result.settings || data[0].settings_data;
            let bestUpdated = bestSettings?.updatedAt || 0;
            
            for (const row of data) {
              const currentUpdated = row.settings_data?.updatedAt || 0;
              if (currentUpdated > bestUpdated) {
                bestSettings = row.settings_data;
                bestUpdated = currentUpdated;
              }
            }
            result.settings = bestSettings;
          }
        });
      promises.push(fetchSettings);
    }

    // Await all network queries concurrently
    await Promise.all(promises);
    
    // Now we can safely merge settings from businesses metadata and app_settings
    let bestSettings = result.settings;
    let bestUpdated = bestSettings?.updatedAt || 0;
    
    if (result.businesses) {
      result.businesses.forEach((b: any) => {
         if (b.appSettings) {
            const currentUpdated = b.appSettings.updatedAt || 0;
            if (currentUpdated > bestUpdated) {
               bestSettings = b.appSettings;
               bestUpdated = currentUpdated;
            }
         }
      });
    }
    
    if (bestSettings) {
      result.settings = bestSettings;
    }

    // Sort and store computed transaction data
    let allTxs: any[] = [];
    txResults.forEach(txRes => {
      const mapped = txRes.data.map(r => {
        const m = fromDbRecord('transactions', r);
        m.type = txRes.type;
        return m;
      });
      allTxs = allTxs.concat(mapped);
    });

    if (allTxs.length > 0) {
      result.transactions = allTxs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    return result;
  } catch (err: any) {
    console.warn("Failed to complete Supabase data pull:", err.message);
    return null;
  }
}

/**
 * syncFullStateToSupabase
 * Backup all local state entities to Cloud Supabase
 */
export async function syncFullStateToSupabase(state: any): Promise<void> {
  if (!isSupabaseConfigured()) return;

  try {
    // Sync core users and businesses
    if (state.users?.length) {
      await liveSyncBulkUpsert('users', state.users);
    }
    if (state.businesses?.length) {
      await liveSyncBulkUpsert('businesses', state.businesses);
    }

    // Sync all relational lists
    for (const [storeKey] of Object.entries(TABLE_MAPPINGS)) {
      if (storeKey === 'users' || storeKey === 'businesses') continue;
      const records = state[storeKey];
      if (records && records.length) {
        await liveSyncBulkUpsert(storeKey, records);
      }
    }

    // Settings
    if (state.currentBusiness?.id && state.settings) {
      await liveSyncSettingsUpsert(state.currentBusiness.id, state.settings);
    }
  } catch (err) {
    console.warn('Failed to dump full state to Cloud:', err);
  }
}
