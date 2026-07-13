/**
 * Mobile API / Socket base URLs
 *
 * For Expo Go on a physical device or Android emulator:
 *   Replace "localhost" with your development machine's LAN IP address.
 *   Example: if your machine is at 192.168.1.42, set:
 *     API_URL  = 'http://192.168.1.42:4000/api'
 *     SOCKET_URL = 'http://192.168.1.42:4000'
 *
 * iOS Simulator can reach the host via "localhost" directly.
 * Android Emulator should use "10.0.2.2" for host loopback:
 *     API_URL  = 'http://10.0.2.2:4000/api'
 *     SOCKET_URL = 'http://10.0.2.2:4000'
 *
 * You can also set these via Expo environment variables by creating an
 * .env file at the root of the MOBILE folder:
 *   EXPO_PUBLIC_API_URL=http://192.168.1.42:4000/api
 *   EXPO_PUBLIC_SOCKET_URL=http://192.168.1.42:4000
 * Variables prefixed with EXPO_PUBLIC_ are automatically inlined by Expo.
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api';

export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:4000';
