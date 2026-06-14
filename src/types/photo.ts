import { storage } from '../firebaseConfig';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export interface Photo {
  uri: string;
  filename: string;
}

export const uploadPhoto = async (photo: Photo): Promise<string> => {
  const storageRef = ref(storage, `farmers/${photo.filename}`);
  const response = await fetch(photo.uri);
  const blob = await response.blob();
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
};
