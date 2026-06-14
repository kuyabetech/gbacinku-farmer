import React, { createContext, useContext, useState, ReactNode } from 'react';

type Farmer = { id: string; name?: string } | null;

type FarmerContextValue = {
  farmer: Farmer;
  setFarmer: (f: Farmer) => void;
};

const FarmerContext = createContext<FarmerContextValue>({
  farmer: null,
  setFarmer: () => {},
});

export const FarmerProvider = ({ children }: { children: ReactNode }) => {
  const [farmer, setFarmer] = useState<Farmer>(null);
  return <FarmerContext.Provider value={{ farmer, setFarmer }}>{children}</FarmerContext.Provider>;
};

export const useFarmer = () => useContext(FarmerContext);

// default export to satisfy `import FarmerProvider from '.../FarmerContext'`
export default FarmerProvider;
