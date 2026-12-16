/*
 * A "Book a Discovery Call" link that opens the dialog in place. It is still a real link to
 * /services?discovery-call=1, so middle-click, "open in new tab" and no-JS visitors reach the
 * dialog on the Services page.
 */
import { Link } from "react-router";
import { useDiscovery } from "./discoveryContext";

export default function DiscoveryCallLink({ children, ...props }) {
  const { openDialog } = useDiscovery();
  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    openDialog(e);
  };
  return (
    <Link to="/services?discovery-call=1" {...props} onClick={onClick}>
      {children}
    </Link>
  );
}
