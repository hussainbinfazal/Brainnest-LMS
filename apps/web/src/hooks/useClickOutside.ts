import { useEffect } from "react";

/**
 * Type for a React ref object pointing to an HTMLElement or null.
 * Used for the elements that should be monitored for outside clicks.
 */
type ClickOutSideRef = React.RefObject<HTMLElement | null>;

/**
 * Hook to detect clicks outside of specified elements.
 *
 * This hook:
 * - Takes an array of refs to elements that should be "inside"
 * - Calls a callback when a click occurs outside all of those elements
 * - Can be enabled/disabled dynamically
 * - Properly cleans up event listeners on unmount
 *
 * Common use cases:
 * - Closing dropdowns, modals, or popovers when clicking outside
 * - Dismissing tooltips or context menus
 * - Handling "click away" interactions
 *
 * @param refs - Array of React refs to elements that count as "inside"
 * @param onOutSideClick - Callback function to execute when an outside click is detected
 * @param enabled - Whether the detection is active (default: true)
 *
 * @example
 * // Basic dropdown close on outside click
 * const dropdownRef = useRef<HTMLDivElement>(null);
 * useClickOutSide([dropdownRef], () => setIsOpen(false));
 *
 * @example
 * // Multiple refs (e.g., button + dropdown content)
 * const buttonRef = useRef<HTMLButtonElement>(null);
 * const contentRef = useRef<HTMLDivElement>(null);
 * useClickOutSide([buttonRef, contentRef], () => setIsOpen(false));
 *
 * @example
 * // Conditionally enabled
 * useClickOutSide([ref], closeHandler, isOpen); // Only active when dropdown is open
 *
 * @complexity O(n) per click where n is the number of refs (typically small)
 *
 * @note Uses "mousedown" event instead of "click" to catch the event
 *       before any default browser behavior (like focus changes)
 */
export const useClickOutSide = (
  refs: ClickOutSideRef[],
  onOutSideClick: () => void,
  enabled = true
): void => {
  useEffect(() => {
    // Skip setup if disabled
    if (!enabled) return;

    /**
     * Event handler for mousedown events.
     * Checks if the click target is outside all monitored refs.
     *
     * @param event - The mouse event from the document
     */
    const handleClickOutSide = (event: MouseEvent): void => {
      const target = event.target as Node;

      // Safety check - ensure target is a valid DOM Node
      if (!(target instanceof Node)) return;

      // Check if the click target is inside any of the monitored refs
      const clickedInside = refs.some((ref) => ref?.current?.contains(target));

      // If clicked outside all refs, trigger the callback
      if (!clickedInside) onOutSideClick();
    };

    // Attach the event listener to the document
    document.addEventListener("mousedown", handleClickOutSide);

    // Cleanup function - remove listener on unmount or dependency change
    return () => {
      document.removeEventListener("mousedown", handleClickOutSide);
    };
  }, [refs, onOutSideClick, enabled]); // Re-run effect if any dependency changes
};