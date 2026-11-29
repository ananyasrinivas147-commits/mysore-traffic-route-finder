import React, {createContext, useContext, useEffect} from 'react';
import {useMapsLibrary} from '@vis.gl/react-google-maps';

interface MapsLibContextValue {
  placesLib: google.maps.PlacesLibrary | null;
  routesLib: google.maps.RoutesLibrary | null;
}

const MapsLibContext = createContext<MapsLibContextValue>({
  placesLib: null,
  routesLib: null,
});

export function useMapsLibContext(): MapsLibContextValue {
  return useContext(MapsLibContext);
}

export const LiveMapsLibProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');

  useEffect(() => {
    // Libraries loaded dynamically via APIProvider
  }, [placesLib, routesLib]);

  return (
    <MapsLibContext.Provider value={{placesLib, routesLib}}>
      {children}
    </MapsLibContext.Provider>
  );
};

export const FallbackMapsLibProvider: React.FC<{
  children: React.ReactNode;
}> = ({children}) => {
  return (
    <MapsLibContext.Provider value={{placesLib: null, routesLib: null}}>
      {children}
    </MapsLibContext.Provider>
  );
};
