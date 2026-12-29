import { render } from "@testing-library/react-native";
import App from "./App";

jest.mock("@react-native-async-storage/async-storage", () =>
	require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

jest.mock("./src/lib/supabase", () => ({
	supabase: {
		auth: {
			getSession: () => Promise.resolve({ data: { session: null } }),
			onAuthStateChange: () => ({
				data: { subscription: { unsubscribe: () => undefined } }
			}),
			signOut: () => Promise.resolve({ error: null }),
			signInWithPassword: () => Promise.resolve({ error: null }),
			signUp: () => Promise.resolve({ error: null }),
			resetPasswordForEmail: () => Promise.resolve({ error: null })
		}
	}
}));

describe("App", () => {
	it("renders the authentication screen", async () => {
		const screen = await render(<App />);
		expect(screen.getByText("Health App")).toBeTruthy();
	});
});
