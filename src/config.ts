import { fetch as expoFetch } from 'expo/fetch';
import { HttpClient, type Fetcher } from './api/http';

export const apiUrl = (__DEV__ ? process.env.EXPO_PUBLIC_API_URL : undefined) || 'https://api.scoutsdesapotres.org/api/v1';
const nativeFetcher: Fetcher = (input, init) => expoFetch(input, init);
export const http = new HttpClient(apiUrl, nativeFetcher);
export const sponsorHttp = new HttpClient(
  process.env.EXPO_PUBLIC_SPONSOR_API_URL || 'https://apichikirlik.scoutsdesapotres.org',
  nativeFetcher,
);
const configuredShare = process.env.EXPO_PUBLIC_SHARE_URL;
export const shareBase = configuredShare && /^https?:\/\//.test(configuredShare)
  ? configuredShare.replace(/\/$/, '')
  : 'https://scoutsdesapotres.org';
export const privacyPolicyUrl = 'https://selimellieh72.github.io/chikirlik-privacy/';
