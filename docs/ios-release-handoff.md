# iOS release handoff (for Nikhil)

**Branch:** `ios/downloads-auth-guard` (pushed to `nikhil-mehta2019/icare-life-learn-mobile`)
**App:** `life.icare.app`, version 1.0.3, Apple team `WYC2S3KA2J` (I Care Learning Private Limited)

A simulator build cannot be released or shared. A shareable iOS build must be a device build signed with a **distribution** certificate (TestFlight / App Store). The Mac used for testing only has *Apple Development* certificates, so the release build has to be made through EAS (which manages distribution credentials) or on a Mac that has the distribution certificate.

## What is on the branch

Based on `ios/offline-learning-v2` (`af8ee3c`, already merged with `main` as of 2026-11-02). Three commits on top:

| Commit | What |
|---|---|
| `1f49c6d` | iOS WebView user agent is an iPhone Safari-style string ending in `iCareAppIOS` (Android keeps its Chrome UA). The web app uses this token to enable the emailed checkout link ("Act Now"). |
| `5f15cfe` | Your `cab57d6` (gate downloads screens behind authentication), cherry-picked. One import conflict resolved in `download-manager.tsx`. |
| `dc090ea` | Hardening for iOS: both downloads screens render nothing while sign-in is unknown or signed out; a session ending while a screen is open clears cached course titles and returns to Learn; downloads load only when signed in; iOS-only detector reports sign-outs that reload the page. New file `store/downloadsAuthGuard.ts`. |

Earlier, already on the base branch: `api_key` header is sent on Android only (Base44 now answers requests with the account API key with 403 `AccountApiKeyBlockedError`; the same public requests work without it). This is what makes **Add Downloads** list courses on iOS.

No `android/` paths are touched. The auth hook returns `true` off iOS and the extra detector is compiled out, so Android keeps your `cab57d6` behaviour.

## Before building

1. **Publish the Base44 fix** `fix/ios-explore-email-feedback` (app `69e27cfb0f37443a073af5db`). The Explore card still shows "Act Now" with no readable confirmation on the published site (checked 2026-12-18, bundle `index-DeaGhlIV.js`). The app loads `https://icare-life-learn.base44.app`, so the fix reaches the iOS app only once published. The change is gated to the iOS app shell. The branch preview needs the Base44 editor login, so the app cannot load it directly.
2. After publishing, re-test the Explore card on a device (see checklist).

## Build and distribute

```bash
git fetch origin && git checkout ios/downloads-auth-guard
npm ci

# Cloud build with EAS-managed distribution credentials (Apple login required)
eas build --platform ios --profile production
```

Notes:
- `eas.json` has no iOS submit config. To upload to TestFlight add `submit.production.ios` (for example `ascAppId`) or run `eas submit -p ios --latest` and answer the prompts. Nothing has been submitted yet.
- Do **not** use the `preview` profile for iOS: it skips prebuild and the build breaks. `ios-test` is an internal device build (needs registered devices).
- `appVersionSource` is `remote` and `production` has `autoIncrement`, so the build number is handled by EAS.

## Test checklist on a real iPhone

| # | Test | Expected |
|---|---|---|
| 1 | Cold launch signed out | Login screen. "My Downloads" never appears, not even briefly. |
| 2 | Direct or restored navigation to downloads while signed out | Nothing shown; returned to Learn. |
| 3 | Sign in | "My Downloads" appears and opens; "Add Downloads" appears and lists courses. |
| 4 | Sign out, then Back / reopen | Buttons gone within a few seconds; screens stay protected; no cached titles. |
| 5 | Existing offline flow (download, play offline) | Unchanged. |
| 6 | Online video full screen | Bottom bar hidden as before. |
| 7 | Explore: unpaid paid course, tap **Act Now** once | "Sending…", then **Resend Link** with a readable confirmation; resend disabled for 60 s. One email arrives. |
| 8 | Safari: same unpaid course | **Enroll Now** still reaches Pay Later / Pay Now. |

Status at the time of writing: tests 1–8 were not completed on a device (tests 1–6 were installed on an iPhone 13 but results were not yet reported; test 7 is blocked on the Base44 publish; test 8 not run).

## Known gaps (not in this branch)

- **FairPlay (DRM):** certificate is obtained and the native key delegate exists, but the key exchange has never been verified against a truly encrypted lesson; protected offline playback and licence renewal are not implemented. See `docs/ios-offline-fairplay-handoff.md`.
- Add Downloads loads courses one request at a time (about 118 requests, roughly a minute). Parallel loading would cut this to a few seconds; it is a shared file, so it needs an Android decision.
- Server throttle on `sendCourseCheckoutLink` uses fixed one-minute windows, so two taps across a minute boundary can both send.
- The native `ios/` folder is gitignored; use EAS (or `npx expo prebuild`) rather than expecting an `ios/` project in the repo.
