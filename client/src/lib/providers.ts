/**
 * "Continue with Google" and "Continue with Apple". See server/src/providers.rs for the whole
 * flow. Each button shows only when its client id is set in `.env.local` or on Vercel.
 */
import { DbConnection } from "../module_bindings";
import { randomCode } from "./randomCode";

export const googleId: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
export const appleId: string = import.meta.env.VITE_APPLE_CLIENT_ID ?? "";

const NONCE_KEY = "mentormatch.nonce";
const BACK_KEY = "mentormatch.back";
const CALLBACK = "/auth/callback";

type Begin = (args: { nonce: string }) => Promise<void>;

/**
 * Send the browser to Google, which comes back to `/auth/callback#id_token=…`.
 * `back` is the page of ours to open after that.
 */
export async function startGoogle(begin: Begin, back: string) {
  const nonce = randomCode();
  await begin({ nonce });
  sessionStorage.setItem(NONCE_KEY, nonce);
  sessionStorage.setItem(BACK_KEY, back);
  location.assign(
    "https://accounts.google.com/o/oauth2/v2/auth?" +
      new URLSearchParams({
        client_id: googleId,
        redirect_uri: location.origin + CALLBACK,
        response_type: "id_token",
        scope: "openid email profile",
        prompt: "select_account",
        nonce,
      }),
  );
}

type AppleAnswer = {
  authorization: { id_token: string };
  user?: { name?: { firstName?: string; lastName?: string } };
};
type AppleSdk = {
  auth: {
    init(options: Record<string, unknown>): void;
    signIn(): Promise<AppleAnswer>;
  };
};

/** Apple uses its own pop-up. It sends the person's name only the first time. */
export async function startApple(begin: Begin) {
  const page = window as unknown as { AppleID?: AppleSdk };
  await loadApple();
  const nonce = randomCode();
  await begin({ nonce });
  page.AppleID!.auth.init({
    clientId: appleId,
    scope: "name email",
    redirectURI: location.origin + CALLBACK,
    usePopup: true,
    nonce,
  });
  const answer = await page.AppleID!.auth.signIn().catch(() => {
    throw new Error("Apple sign in was closed before it finished.");
  });
  const { firstName = "", lastName = "" } = answer.user?.name ?? {};
  await finish(
    answer.authorization.id_token,
    `${firstName} ${lastName}`.trim(),
  );
}

let apple: Promise<void> | undefined;

/**
 * Load Apple's script once. `prepareApple` does it early, because a browser may block the
 * pop-up if it opens too long after the click.
 */
function loadApple() {
  apple ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
    script.onload = () => resolve();
    script.onerror = () => {
      apple = undefined; // The next click tries again.
      reject(new Error("Apple sign in did not load."));
    };
    document.head.append(script);
  });
  return apple;
}

/** For `useEffect` in screens with an Apple button. */
export const prepareApple = () => {
  // A failure here isn't worth showing. Clicking the button tries again.
  if (appleId) loadApple().catch(() => {});
};

/** The part of a token anyone can read. The server is what checks that it is real. */
export function readClaims(token: string): Record<string, unknown> {
  const body = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
  if (!body) return {};
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/**
 * Finish coming back from Google.
 *
 * The nonce in the token must be the one this browser made. Without this check, someone could
 * send a victim a Google link with their own nonce in it, and be signed in as the victim.
 */
export async function finishGoogle(fragment: string) {
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  const nonce = sessionStorage.getItem(NONCE_KEY);
  sessionStorage.removeItem(NONCE_KEY);
  const token = params.get("id_token");
  if (!token) throw new Error("Google sign in was cancelled.");
  if (!nonce || readClaims(token).nonce !== nonce)
    throw new Error("That sign in started in another browser. Try again.");
  await finish(token, "");
}

/** The page that sent someone to Google. */
export const pageBefore = () =>
  sessionStorage.getItem(BACK_KEY) ?? "/dashboard";

/**
 * Open a second, short connection with the provider's token. SpacetimeDB checks the token's
 * signature, then our server signs in the browser that owns the nonce.
 */
function finish(token: string, displayName: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Sign in took too long. Try again.")),
      20_000,
    );
    DbConnection.builder()
      .withUri(import.meta.env.VITE_STDB_HOST)
      .withDatabaseName(import.meta.env.VITE_STDB_DB)
      .withToken(token)
      .onConnect((connection) => {
        connection.reducers
          .finishProviderSignIn({ displayName })
          .then(resolve, reject)
          .finally(() => {
            clearTimeout(timer);
            connection.disconnect();
          });
      })
      .onConnectError(() => {
        clearTimeout(timer);
        reject(new Error("We couldn't check that sign in. Try again."));
      })
      .build();
  });
}
