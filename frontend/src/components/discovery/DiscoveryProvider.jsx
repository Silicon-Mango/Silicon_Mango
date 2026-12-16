/*
 * The discovery call dialog, mounted once in the app shell so "Book a Discovery Call" opens it in
 * place on any page (home, services, about, ...) instead of navigating away.
 *
 *   useDiscovery().openDialog   (discoveryContext.js) opens the dialog (pass the click event so focus returns to the
 *                               button afterwards)
 *   /services?discovery-call=1  also opens it on arrival (shareable link); the flag is then
 *                               dropped so a refresh or the back button doesn't reopen it
 *
 * The dialog has its own stylesheet (discovery-dialog.css, classes prefixed dcd-) so it looks the
 * same whichever page's stylesheet bundle is loaded behind it.
 */
import { useEffect } from "react";
import { useSearchParams } from "react-router";
import "./discovery-dialog.css";
import DiscoveryCallDialog from "./DiscoveryCallDialog";
import { DiscoveryContext } from "./discoveryContext";
import { useDiscoveryDialog } from "./useDiscoveryDialog";

export default function DiscoveryProvider({ children }) {
  const dialog = useDiscoveryDialog();
  const { openDialog } = dialog;

  const [searchParams, setSearchParams] = useSearchParams();
  const wantsDialog = searchParams.has("discovery-call");
  useEffect(() => {
    if (!wantsDialog) return;
    openDialog();
    setSearchParams(
      (prev) => {
        prev.delete("discovery-call");
        return prev;
      },
      { replace: true },
    );
  }, [wantsDialog, openDialog, setSearchParams]);

  return (
    <DiscoveryContext.Provider value={{ openDialog }}>
      {children}
      <DiscoveryCallDialog dialog={dialog} />
    </DiscoveryContext.Provider>
  );
}
