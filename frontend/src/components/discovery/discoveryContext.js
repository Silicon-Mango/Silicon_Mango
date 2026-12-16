import { createContext, useContext } from "react";

export const DiscoveryContext = createContext(null);

/** { openDialog(event?) }: opens the discovery call dialog from anywhere in the app. */
export const useDiscovery = () => useContext(DiscoveryContext);
