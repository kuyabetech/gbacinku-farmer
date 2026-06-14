import * as SQLite from 'expo-sqlite';
import { FarmerProfile } from '../types/FarmerTypes';
import { showToast } from './toast';

const db = SQLite.openDatabase('gbacinku.db');
const TIMEOUT = 10000; // 10 seconds timeout

export const initDatabase = () => {
  db.transaction(tx => {
    tx.executeSql(`
      CREATE TABLE IF NOT EXISTS farmers (
        id TEXT PRIMARY KEY,
        biodata TEXT,
        farm TEXT,
        photos TEXT,
        meta TEXT,
        searchIndex TEXT
      );
    `);
  });
};

export const saveFarmer = (farmer: FarmerProfile): Promise<string> => {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Operation timed out'));
      showToast.error('Save operation timed out');
    }, TIMEOUT);

    try {
      const searchIndex = `${farmer.biodata.name} ${farmer.biodata.phone}`.toLowerCase();
      
      db.transaction(tx => {
        tx.executeSql(
          `INSERT OR REPLACE INTO farmers (id, biodata, farm, photos, meta, searchIndex) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            farmer.id || Date.now().toString(),
            JSON.stringify(farmer.biodata),
            JSON.stringify(farmer.farm),
            JSON.stringify(farmer.photos),
            JSON.stringify(farmer.meta),
            searchIndex
          ],
          (_, result) => {
            clearTimeout(timeoutId);
            showToast.success('Farmer data saved successfully');
            resolve(result.insertId.toString());
          },
          (_, error) => {
            clearTimeout(timeoutId);
            showToast.error('Failed to save farmer data');
            reject(error);
          }
        );
      },
      (error) => {
        clearTimeout(timeoutId);
        showToast.error('Transaction failed');
        reject(error);
      });
    } catch (error) {
      clearTimeout(timeoutId);
      showToast.error('Unexpected error during save');
      reject(error);
    }
  });
};

export const checkDuplicate = async (
  phone: string,
  idNumber?: string,
  coordinates?: { latitude: number; longitude: number }
): Promise<boolean> => {
  return new Promise((resolve) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM farmers WHERE 
         searchIndex LIKE ? OR 
         searchIndex LIKE ?`,
        [`%${phone}%`, idNumber ? `%${idNumber}%` : ''],
        (_, { rows }) => {
          if (rows.length > 0) {
            showToast.warning('A farmer with similar details already exists');
          }
          if (rows.length === 0) {
            resolve(false);
            return;
          }
          
          // If coordinates provided, check proximity
          if (coordinates) {
            const nearbyFarmer = rows.array.find(farmer => {
              const farmData = JSON.parse(farmer.farm);
              return isNearby(coordinates, farmData.coordinates, 0.1); // 0.1 km threshold
            });
            resolve(!!nearbyFarmer);
            return;
          }
          
          resolve(true);
        }
      );
    });
  });
};

const isNearby = (coord1: Coordinates, coord2: Coordinates, thresholdKm: number): boolean => {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(coord2.latitude - coord1.latitude);
  const dLon = toRad(coord2.longitude - coord1.longitude);
  const lat1 = toRad(coord1.latitude);
  const lat2 = toRad(coord2.latitude);

  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
           Math.sin(dLon/2) * Math.sin(dLon/2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  
  return distance <= thresholdKm;
};

const toRad = (degrees: number): number => degrees * Math.PI / 180;
