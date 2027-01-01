"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchUserLocation } from "@/lib/helpers/getUserLocation";
import { clientLogger } from "@/utils/clientLogger/clientLogger";

/**
 * Shape of the user location data returned from the API.
 *
 * @interface UserLocation
 * @property {string} country_name - The user's country name
 * @property {string} [city] - Optional city name
 * @property {unknown} [key: string] - Additional location properties
 */
interface UserLocation {
  country_name: string;
  city?: string;
  [key: string]: unknown;
}

/**
 * Configuration options for the useUserLocation hook.
 *
 * @interface UseUserLocationOptions
 * @property {boolean} [enabled=true] - Whether to automatically fetch location on mount
 */
interface UseUserLocationOptions {
  enabled?: boolean;
}

/**
 * Return type of the useUserLocation hook.
 *
 * @interface UseUserLocationResult
 * @property {UserLocation | undefined} location - The fetched location data
 * @property {boolean} loading - Whether a fetch operation is in progress
 * @property {string | undefined} error - Error message if fetch failed
 * @property {Function} refetch - Function to manually trigger a re-fetch
 */
interface UseUserLocationResult {
  location: UserLocation | undefined;
  loading: boolean;
  error: string | undefined;
  refetch: () => Promise<UserLocation | undefined>;
}

/**
 * React hook for fetching and managing user location data.
 *
 * This hook:
 * - Automatically fetches user location on mount (when enabled)
 * - Provides loading and error states
 * - Returns a refetch function for manual refresh
 * - Uses clientLogger for error tracking
 *
 * @param options - Configuration options for the hook
 * @param options.enabled - Whether to fetch on mount (default: true)
 * @returns Object containing location data, loading state, error, and refetch function
 *
 * @example
 * // Basic usage in a component
 * const { location, loading, error, refetch } = useUserLocation();
 *
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error} />;
 * return <div>Welcome from {location?.country_name}!</div>;
 *
 * @example
 * // With manual fetch trigger
 * const { location, loading, refetch } = useUserLocation({ enabled: false });
 *
 * return (
 *   <button onClick={() => refetch()} disabled={loading}>
 *     {loading ? 'Loading...' : 'Get Location'}
 *   </button>
 * );
 */
export const useUserLocation = ({
  enabled = true,
}: UseUserLocationOptions = {}): UseUserLocationResult => {
  // State for the fetched location data
  const [location, setLocation] = useState<UserLocation | undefined>();
  // State for loading indicator
  const [loading, setLoading] = useState<boolean>(enabled);
  // State for error messages
  const [error, setError] = useState<string | undefined>();

  /**
   * Fetches the user's location from the API.
   *
   * Updates loading state, clears previous errors, fetches location,
   * and sets either the location data or an error message.
   *
   * @returns Promise resolving to the fetched location or undefined on error
   */
  const refetch = useCallback(async (): Promise<UserLocation | undefined> => {
    setLoading(true);
    setError(undefined);

    try {
      // Call the API to fetch user location
      const userLocation = await fetchUserLocation();

      // Handle case where API returns null/undefined
      if (!userLocation) {
        throw new Error("Unable to fetch user location");
      }

      // Update location state with fetched data
      setLocation(userLocation);
      return userLocation;
    } catch (fetchError: unknown) {
      // Extract error message from error object
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to fetch user location";

      // Log the error for monitoring
      clientLogger.error(
        "Something went wrong while fetching Location with API",
        { message }
      );

      // Set error state for UI display
      setError(message);
      return undefined;
    } finally {
      // Always clear loading state when done
      setLoading(false);
    }
  }, []);

  // Effect: fetch location on mount and when enabled changes
  useEffect(() => {
    if (enabled) {
      void refetch();
    } else {
      setLoading(false);
    }
  }, [enabled, refetch]);

  return { location, loading, error, refetch };
};