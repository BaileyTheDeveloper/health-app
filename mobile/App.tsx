import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { Session } from "@supabase/supabase-js";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { apiRequest } from "./src/lib/api";
import { supabase } from "./src/lib/supabase";

const Stack = createNativeStackNavigator();

function getBrowserOrigin(): string | undefined {
	if (typeof window === "undefined") return undefined;
	const location = (window as typeof window & { location?: { origin?: string } }).location;
	return location?.origin && location.origin !== "null" ? location.origin : undefined;
}

type Profile = {
	id: string;
	timeZone: string;
	massUnit: "KG" | "LB";
	foodUnit: "GRAM" | "OZ" | "SERVING";
	theme: "LIGHT" | "DARK" | "SYSTEM";
};

function AuthScreen({
	mode,
	setMode,
}: {
	mode: "sign-in" | "sign-up" | "recover";
	setMode: (mode: "sign-in" | "sign-up" | "recover") => void;
}) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [busy, setBusy] = useState(false);

	const submit = async () => {
		setBusy(true);
		try {
			if (mode === "recover") {
				const redirectTo = getBrowserOrigin();
				const { error } = await supabase.auth.resetPasswordForEmail(
					email.trim(),
					redirectTo ? { redirectTo } : undefined
				);
				if (error) throw error;
				Alert.alert(
					"Recovery email sent",
					"Check your email for the password reset link."
				);
			} else if (mode === "sign-up") {
				const emailRedirectTo = getBrowserOrigin();
				const { error } = await supabase.auth.signUp({
					email: email.trim(),
					password,
					options: emailRedirectTo ? { emailRedirectTo } : undefined,
				});
				if (error) throw error;
				Alert.alert(
					"Check your email",
					"Confirm your account if email confirmation is enabled."
				);
			} else {
				const { error } = await supabase.auth.signInWithPassword({
					email: email.trim(),
					password,
				});
				if (error) throw error;
			}
		} catch (error) {
			Alert.alert(
				"Authentication error",
				error instanceof Error ? error.message : "Please try again."
			);
		} finally {
			setBusy(false);
		}
	};

	return (
		<View style={styles.screen}>
			<Text accessibilityRole="header" style={styles.title}>
				Health App
			</Text>
			{mode !== "recover" && (
				<TextInput
					accessibilityLabel="Email"
					autoCapitalize="none"
					keyboardType="email-address"
					placeholder="Email"
					style={styles.input}
					value={email}
					onChangeText={setEmail}
				/>
			)}
			{mode !== "recover" && (
				<TextInput
					accessibilityLabel="Password"
					secureTextEntry
					placeholder="Password"
					style={styles.input}
					value={password}
					onChangeText={setPassword}
				/>
			)}
			{mode === "recover" && (
				<TextInput
					accessibilityLabel="Email"
					autoCapitalize="none"
					keyboardType="email-address"
					placeholder="Email"
					style={styles.input}
					value={email}
					onChangeText={setEmail}
				/>
			)}
			<Pressable
				accessibilityRole="button"
				disabled={busy}
				onPress={submit}
				style={styles.button}
			>
				{busy ? (
					<ActivityIndicator color="#fff" />
				) : (
					<Text style={styles.buttonText}>
						{mode === "sign-up"
							? "Create account"
							: mode === "recover"
							? "Send recovery email"
							: "Sign in"}
					</Text>
				)}
			</Pressable>
			{mode !== "sign-up" && (
				<Pressable
					accessibilityRole="button"
					onPress={() => setMode("sign-up")}
				>
					<Text style={styles.link}>Create account</Text>
				</Pressable>
			)}
			{mode !== "sign-in" && (
				<Pressable
					accessibilityRole="button"
					onPress={() => setMode("sign-in")}
				>
					<Text style={styles.link}>Back to sign in</Text>
				</Pressable>
			)}
			{mode === "sign-in" && (
				<Pressable
					accessibilityRole="button"
					onPress={() => setMode("recover")}
				>
					<Text style={styles.link}>Forgot password?</Text>
				</Pressable>
			)}
			<StatusBar style="auto" />
		</View>
	);
}

function ProfileScreen({
	session,
	onSignOut,
}: {
	session: Session;
	onSignOut: () => void;
}) {
	const [profile, setProfile] = useState<Profile | null>(null);
	const [busy, setBusy] = useState(true);

	const load = async () => {
		setBusy(true);
		try {
			const loaded = await apiRequest<Profile>("/profiles/me", session.access_token);
			setProfile(loaded);
		} catch (error) {
			Alert.alert(
				"Profile error",
				error instanceof Error ? error.message : "Unable to load profile."
			);
		} finally {
			setBusy(false);
		}
	};

	useEffect(() => {
		void load();
	}, [session.access_token]);

	const save = async () => {
		if (!profile) return;
		setBusy(true);
		try {
			const saved = await apiRequest<Profile>(
				"/profiles/me/preferences",
				session.access_token,
				{
					method: "PUT",
					body: JSON.stringify(profile),
				}
			);
			setProfile(saved);
			Alert.alert("Saved", "Profile preferences updated.");
		} catch (error) {
			Alert.alert(
				"Save error",
				error instanceof Error ? error.message : "Unable to save preferences."
			);
		} finally {
			setBusy(false);
		}
	};

	const deleteAccount = () => {
		Alert.alert(
			"Delete account",
			"This will request deletion of your app data and sign you out.",
			[
				{ text: "Cancel", style: "cancel" },
				{
					text: "Delete",
					style: "destructive",
					onPress: async () => {
						try {
							await apiRequest<{ deleted: boolean }>(
								"/profiles/me",
								session.access_token,
								{ method: "DELETE" }
							);
							await AsyncStorage.clear();
							await supabase.auth.signOut();
							onSignOut();
						} catch (error) {
							Alert.alert(
								"Deletion error",
								error instanceof Error ? error.message : "Unable to request deletion."
							);
						}
					},
				},
			]
		);
	};

	if (busy && !profile)
		return (
			<View style={styles.screen}>
				<ActivityIndicator />
			</View>
		);
	if (!profile)
		return (
			<View style={styles.screen}>
				<Pressable onPress={load}>
					<Text style={styles.link}>Retry</Text>
				</Pressable>
			</View>
		);

	return (
		<View style={styles.screen}>
			<Text accessibilityRole="header" style={styles.title}>
				Profile
			</Text>
			<TextInput
				accessibilityLabel="Time zone"
				style={styles.input}
				value={profile.timeZone}
				onChangeText={(timeZone) =>
					setProfile({ ...profile, timeZone })
				}
			/>
			<View style={styles.choiceRow}>
				{(["KG", "LB"] as const).map((unit) => (
					<Pressable
						key={unit}
						accessibilityRole="button"
						onPress={() => setProfile({ ...profile, massUnit: unit })}
						style={[
							styles.choice,
							profile.massUnit === unit && styles.choiceActive,
						]}
					>
						<Text>{unit}</Text>
					</Pressable>
				))}
			</View>
			<View style={styles.choiceRow}>
				{(["GRAM", "OZ", "SERVING"] as const).map((unit) => (
					<Pressable
						key={unit}
						accessibilityRole="button"
						onPress={() => setProfile({ ...profile, foodUnit: unit })}
						style={[
							styles.choice,
							profile.foodUnit === unit && styles.choiceActive,
						]}
					>
						<Text>{unit}</Text>
					</Pressable>
				))}
			</View>
			<View style={styles.choiceRow}>
				{(["LIGHT", "DARK", "SYSTEM"] as const).map((theme) => (
					<Pressable
						key={theme}
						accessibilityRole="button"
						onPress={() => setProfile({ ...profile, theme })}
						style={[
							styles.choice,
							profile.theme === theme && styles.choiceActive,
						]}
					>
						<Text>{theme}</Text>
					</Pressable>
				))}
			</View>
			<Pressable
				accessibilityRole="button"
				disabled={busy}
				onPress={save}
				style={styles.button}
			>
				<Text style={styles.buttonText}>Save preferences</Text>
			</Pressable>
			<Pressable
				accessibilityRole="button"
				onPress={async () => {
					await supabase.auth.signOut();
					onSignOut();
				}}
			>
				<Text style={styles.link}>Sign out</Text>
			</Pressable>
			<Pressable
				accessibilityRole="button"
				onPress={deleteAccount}
			>
				<Text style={[styles.link, styles.danger]}>Delete account data</Text>
			</Pressable>
		</View>
	);
}

export default function App() {
	const [session, setSession] = useState<Session | null>(null);
	const [mode, setMode] = useState<"sign-in" | "sign-up" | "recover">("sign-in");

	useEffect(() => {
		supabase.auth.getSession().then(({ data }) => setSession(data.session));
		const { data } = supabase.auth.onAuthStateChange((_event, nextSession) =>
			setSession(nextSession)
		);
		return () => data.subscription.unsubscribe();
	}, []);

	return (
		<NavigationContainer>
			<Stack.Navigator>
				{session ? (
					<Stack.Screen name="Profile">
						{() => <ProfileScreen session={session} onSignOut={() => setSession(null)} />}
					</Stack.Screen>
				) : (
					<Stack.Screen name="Auth">
						{() => <AuthScreen mode={mode} setMode={setMode} />}
					</Stack.Screen>
				)}
			</Stack.Navigator>
		</NavigationContainer>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#fff",
		alignItems: "stretch",
		justifyContent: "center",
		padding: 24,
	},
	title: {
		fontSize: 24,
		fontWeight: "700",
		textAlign: "center",
		marginBottom: 20,
	},
	subtitle: {
		marginTop: 8,
	},
	input: {
		borderWidth: 1,
		borderColor: "#aaa",
		borderRadius: 8,
		paddingHorizontal: 12,
		paddingVertical: 12,
		marginBottom: 12,
	},
	button: {
		backgroundColor: "#174ea6",
		borderRadius: 8,
		paddingVertical: 14,
		alignItems: "center",
		marginBottom: 12,
	},
	buttonText: {
		color: "#fff",
		fontWeight: "700",
	},
	link: {
		textAlign: "center",
		color: "#174ea6",
		paddingVertical: 8,
	},
	danger: {
		color: "#b00020",
	},
	choiceRow: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 8,
		marginBottom: 12,
	},
	choice: {
		borderWidth: 1,
		borderColor: "#aaa",
		borderRadius: 8,
		paddingHorizontal: 12,
		paddingVertical: 10,
	},
	choiceActive: {
		backgroundColor: "#dbe8ff",
		borderColor: "#174ea6",
	},
});
