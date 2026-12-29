import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { Session } from "@supabase/supabase-js";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { apiRequest } from "./src/lib/api";
import { supabase } from "./src/lib/supabase";

type RootStackParamList = {
	Auth: undefined;
	Profile: undefined;
	Diary: undefined;
	AddFood: undefined;
	Workouts: undefined;
	Progress: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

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
	restTimerSeconds: number;
};

type Food = {
	id: string;
	name: string;
	basisType: "PER_100G" | "PER_SERVING";
	basisQuantity: string;
	servingMassG: string | null;
	calories: string | null;
	proteinG: string | null;
	carbsG: string | null;
	fatG: string | null;
};

type DiaryEntry = {
	id: string;
	mealCategory: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
	quantity: string;
	selectedUnit: "GRAM" | "OZ" | "SERVING";
	foodSnapshot: {
		name?: string;
	};
	computedNutrients: {
		calories: string | null;
		proteinG: string | null;
		carbsG: string | null;
		fatG: string | null;
	};
};

type ProviderFood = {
	externalId: string;
	name: string;
	barcode: string | null;
	basisType: "PER_100G";
	basisQuantity: 100;
	servingMassG: null;
	calories: number | null;
	proteinG: number | null;
	carbsG: number | null;
	fatG: number | null;
};

type Preset = {
	id: string;
	name: string;
	items: Array<{ foodId: string; quantity: string; selectedUnit: string; food: Food }>;
};

type WorkoutExercise = {
	id: string;
	name: string;
	muscles: string[];
	instructions: string;
};

type RoutineSet = { id: string; setOrder: number; targetReps: number | null; targetWeightKg: string | null };
type RoutineExercise = { id: string; exercise: WorkoutExercise; sets: RoutineSet[] };
type Routine = { id: string; name: string; exercises: RoutineExercise[] };
type PerformedSet = { id: string; setOrder: number; reps: number | null; weightKg: string | null; completedAt: string | null };
type SessionExercise = { id: string; exerciseSnapshot: { name: string }; sets: PerformedSet[] };
type WorkoutSession = { id: string; name: string; startedAt: string; endedAt: string | null; exercises: SessionExercise[] };
type PersonalRecord = { exerciseId: string; exerciseName: string; maxWeightKg: number | null; maxReps: number | null; maxRepsWeightKg: number | null; estimated1RmKg: number | null };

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
	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
			<ScrollView>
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
				<TextInput
					accessibilityLabel="Rest timer seconds"
					keyboardType="number-pad"
					placeholder="Rest timer seconds"
					style={styles.input}
					value={String(profile.restTimerSeconds)}
					onChangeText={(value) => setProfile({ ...profile, restTimerSeconds: Math.max(15, Number(value) || 15) })}
				/>
				<Pressable
					accessibilityRole="button"
					onPress={() => navigation.navigate("Diary")}
					style={styles.button}
				>
					<Text style={styles.buttonText}>Nutrition diary</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={() => navigation.navigate("Workouts")}
					style={styles.button}
				>
					<Text style={styles.buttonText}>Workouts</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={() => navigation.navigate("Progress")}
					style={styles.button}
				>
					<Text style={styles.buttonText}>Progress</Text>
				</Pressable>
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
			</ScrollView>
		</View>
	);
}

function AddFoodScreen({ session }: { session: Session }) {
	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
	const [name, setName] = useState("");
	const [basisType, setBasisType] = useState<"PER_100G" | "PER_SERVING">("PER_100G");
	const [servingMassG, setServingMassG] = useState("");
	const [calories, setCalories] = useState("");
	const [proteinG, setProteinG] = useState("");
	const [carbsG, setCarbsG] = useState("");
	const [fatG, setFatG] = useState("");
	const [busy, setBusy] = useState(false);

	const save = async () => {
		setBusy(true);
		try {
			await apiRequest<Food>("/foods", session.access_token, {
				method: "POST",
				body: JSON.stringify({
					name,
					basisType,
					basisQuantity: basisType === "PER_100G" ? 100 : 1,
					servingMassG: servingMassG.trim() ? Number(servingMassG) : null,
					calories: calories.trim() ? Number(calories) : null,
					proteinG: proteinG.trim() ? Number(proteinG) : null,
					carbsG: carbsG.trim() ? Number(carbsG) : null,
					fatG: fatG.trim() ? Number(fatG) : null,
				}),
			});
			Alert.alert("Saved", "Manual food created.");
			navigation.goBack();
		} catch (error) {
			Alert.alert("Save error", error instanceof Error ? error.message : "Unable to save food.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<ScrollView contentContainerStyle={styles.screenScrollable}>
			<Text accessibilityRole="header" style={styles.title}>Add manual food</Text>
			<TextInput accessibilityLabel="Food name" placeholder="Food name" style={styles.input} value={name} onChangeText={setName} />
			<View style={styles.choiceRow}>
				{(["PER_100G", "PER_SERVING"] as const).map((basis) => (
					<Pressable key={basis} accessibilityRole="button" onPress={() => setBasisType(basis)} style={[styles.choice, basisType === basis && styles.choiceActive]}>
						<Text>{basis === "PER_100G" ? "Per 100 g" : "Per serving"}</Text>
					</Pressable>
				))}
			</View>
			<TextInput accessibilityLabel="Serving mass grams" keyboardType="decimal-pad" placeholder="Serving mass (g, optional)" style={styles.input} value={servingMassG} onChangeText={setServingMassG} />
			<TextInput accessibilityLabel="Calories" keyboardType="decimal-pad" placeholder="Calories" style={styles.input} value={calories} onChangeText={setCalories} />
			<TextInput accessibilityLabel="Protein grams" keyboardType="decimal-pad" placeholder="Protein (g)" style={styles.input} value={proteinG} onChangeText={setProteinG} />
			<TextInput accessibilityLabel="Carbohydrate grams" keyboardType="decimal-pad" placeholder="Carbs (g)" style={styles.input} value={carbsG} onChangeText={setCarbsG} />
			<TextInput accessibilityLabel="Fat grams" keyboardType="decimal-pad" placeholder="Fat (g)" style={styles.input} value={fatG} onChangeText={setFatG} />
			<Pressable accessibilityRole="button" disabled={busy} onPress={save} style={styles.button}><Text style={styles.buttonText}>Save food</Text></Pressable>
		</ScrollView>
	);
}

function DiaryScreen({ session }: { session: Session }) {
	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
	const [localDate, setLocalDate] = useState(new Date().toISOString().slice(0, 10));
	const [foods, setFoods] = useState<Food[]>([]);
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [totals, setTotals] = useState({ calories: "0", proteinG: "0", carbsG: "0", fatG: "0" });
	const [foodId, setFoodId] = useState("");
	const [quantity, setQuantity] = useState("100");
	const [unit, setUnit] = useState<"GRAM" | "OZ" | "SERVING">("GRAM");
	const [meal, setMeal] = useState<"BREAKFAST" | "LUNCH" | "DINNER" | "SNACK">("BREAKFAST");
	const [busy, setBusy] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [barcode, setBarcode] = useState("");
	const [providerResults, setProviderResults] = useState<ProviderFood[]>([]);
	const [favorites, setFavorites] = useState<Food[]>([]);
	const [presets, setPresets] = useState<Preset[]>([]);
	const [presetName, setPresetName] = useState("");

	const load = async () => {
		setBusy(true);
		try {
			const [foodList, diary, favoriteList, presetList] = await Promise.all([
				apiRequest<Food[]>("/foods", session.access_token),
				apiRequest<{ entries: DiaryEntry[]; totals: typeof totals }>(`/diary?date=${encodeURIComponent(localDate)}`, session.access_token),
				apiRequest<Food[]>("/favorites", session.access_token),
				apiRequest<Preset[]>("/presets", session.access_token),
			]);
			setFoods(foodList);
			setEntries(diary.entries);
			setTotals(diary.totals);
			setFavorites(favoriteList);
			setPresets(presetList);
			if (!foodId && foodList.length > 0) setFoodId(foodList[0].id);
		} catch (error) {
			Alert.alert("Diary error", error instanceof Error ? error.message : "Unable to load diary.");
		} finally {
			setBusy(false);
		}
	};

	useEffect(() => { void load(); }, [session.access_token, localDate]);

	const searchProvider = async () => {
		try {
			const result = await apiRequest<{ unavailable: boolean; foods: ProviderFood[] }>(`/foods/search?q=${encodeURIComponent(searchQuery)}`, session.access_token);
			if (result.unavailable) Alert.alert("Provider unavailable", "No lookup was performed. Use manual entry or try again.");
			setProviderResults(result.foods);
		} catch (error) {
			Alert.alert("Search error", error instanceof Error ? error.message : "Unable to search foods.");
		}
	};

	const lookupBarcode = async () => {
		const normalizedBarcode = barcode.trim();
		if (!/^\d{8,14}$/.test(normalizedBarcode)) {
			Alert.alert("Invalid barcode", "Enter a numeric barcode containing 8 to 14 digits.");
			return;
		}
		try {
			const result = await apiRequest<{ unavailable: boolean; food: ProviderFood | null }>(`/foods/barcode/${encodeURIComponent(normalizedBarcode)}`, session.access_token);
			if (result.unavailable) Alert.alert("Provider unavailable", "Try manual entry.");
			else if (!result.food) Alert.alert("No match", "No provider product was found.");
			else setProviderResults([result.food]);
		} catch (error) {
			Alert.alert("Barcode error", error instanceof Error ? error.message : "Unable to lookup barcode.");
		}
	};

	const importProviderFood = async (providerFood: ProviderFood) => {
		try {
			const imported = await apiRequest<Food>("/foods/import", session.access_token, {
				method: "POST",
				body: JSON.stringify(providerFood),
			});
			await load();
			setFoodId(imported.id);
			Alert.alert("Imported", `${imported.name} is available for logging.`);
		} catch (error) {
			Alert.alert("Import error", error instanceof Error ? error.message : "Unable to import food.");
		}
	};

	const toggleFavorite = async (id: string) => {
		const isFavorite = favorites.some((food) => food.id === id);
		try {
			await apiRequest(`/favorites/${id}`, session.access_token, { method: isFavorite ? "DELETE" : "PUT" });
			await load();
		} catch (error) {
			Alert.alert("Favorite error", error instanceof Error ? error.message : "Unable to update favorite.");
		}
	};

	const logPreset = async (presetId: string) => {
		try {
			await apiRequest(`/presets/${presetId}/log`, session.access_token, {
				method: "POST",
				body: JSON.stringify({ localDate, mealCategory: meal }),
			});
			await load();
		} catch (error) {
			Alert.alert("Preset error", error instanceof Error ? error.message : "Unable to log preset.");
		}
	};

	const createPreset = async () => {
		if (!presetName.trim() || !foodId) {
			Alert.alert("Preset needs a name and food", "Enter a preset name and select a food.");
			return;
		}
		try {
			await apiRequest("/presets", session.access_token, {
				method: "POST",
				body: JSON.stringify({ name: presetName, items: [{ foodId, quantity: Number(quantity), unit }] }),
			});
			setPresetName("");
			await load();
		} catch (error) {
			Alert.alert("Preset error", error instanceof Error ? error.message : "Unable to create preset.");
		}
	};

	const addEntry = async () => {
		if (!foodId) {
			Alert.alert("Add a food", "Create a manual food before logging a diary entry.");
			return;
		}
		setBusy(true);
		try {
			await apiRequest("/diary", session.access_token, {
				method: "POST",
				body: JSON.stringify({ foodId, localDate, mealCategory: meal, quantity: Number(quantity), selectedUnit: unit }),
			});
			await load();
		} catch (error) {
			Alert.alert("Log error", error instanceof Error ? error.message : "Unable to log entry.");
		} finally {
			setBusy(false);
		}
	};

	const deleteEntry = async (id: string) => {
		try {
			await apiRequest(`/diary/${id}`, session.access_token, { method: "DELETE" });
			await load();
		} catch (error) {
			Alert.alert("Delete error", error instanceof Error ? error.message : "Unable to delete entry.");
		}
	};

	return (
		<ScrollView contentContainerStyle={styles.screenScrollable}>
			<Text accessibilityRole="header" style={styles.title}>Nutrition diary</Text>
			<TextInput accessibilityLabel="Diary date" style={styles.input} value={localDate} onChangeText={setLocalDate} />
			<View style={styles.totalsCard}>
				<Text>Calories: {formatWholeNutrition(totals.calories)}</Text>
				<Text>Protein: {formatWholeNutrition(totals.proteinG)} g</Text>
				<Text>Carbs: {formatWholeNutrition(totals.carbsG)} g</Text>
				<Text>Fat: {formatWholeNutrition(totals.fatG)} g</Text>
			</View>
			<Pressable accessibilityRole="button" onPress={() => navigation.navigate("AddFood")} style={styles.button}><Text style={styles.buttonText}>Add manual food</Text></Pressable>
			<Text style={styles.sectionTitle}>Log food</Text>
			{foods.length === 0 ? <Text>No foods available. Add a manual food first.</Text> : (
				<View>
					<View style={styles.choiceRow}>{foods.map((food) => <Pressable key={food.id} accessibilityRole="button" onPress={() => setFoodId(food.id)} style={[styles.choice, foodId === food.id && styles.choiceActive]}><Text>{food.name}</Text></Pressable>)}</View>
					<TextInput accessibilityLabel="Quantity" keyboardType="decimal-pad" style={styles.input} value={quantity} onChangeText={setQuantity} />
					<View style={styles.choiceRow}>{(["GRAM", "OZ", "SERVING"] as const).map((value) => <Pressable key={value} accessibilityRole="button" onPress={() => setUnit(value)} style={[styles.choice, unit === value && styles.choiceActive]}><Text>{value}</Text></Pressable>)}</View>
					<View style={styles.choiceRow}>{(["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const).map((value) => <Pressable key={value} accessibilityRole="button" onPress={() => setMeal(value)} style={[styles.choice, meal === value && styles.choiceActive]}><Text>{value}</Text></Pressable>)}</View>
					<Pressable accessibilityRole="button" disabled={busy} onPress={addEntry} style={styles.button}><Text style={styles.buttonText}>Log entry</Text></Pressable>
				</View>
			)}
			<Text style={styles.sectionTitle}>Provider search</Text>
			<TextInput accessibilityLabel="Search foods" placeholder="Search by name" style={styles.input} value={searchQuery} onChangeText={setSearchQuery} />
			<Pressable accessibilityRole="button" onPress={searchProvider} style={styles.button}><Text style={styles.buttonText}>Search</Text></Pressable>
			<TextInput accessibilityLabel="Barcode" keyboardType="number-pad" placeholder="Barcode" style={styles.input} value={barcode} onChangeText={setBarcode} />
			<Pressable accessibilityRole="button" onPress={lookupBarcode} style={styles.button}><Text style={styles.buttonText}>Lookup barcode</Text></Pressable>
			{providerResults.length > 0 && (
				<View>
					<Text style={styles.sectionTitle}>Results</Text>
					{providerResults.map((food) => (
						<View key={food.externalId} style={styles.providerCard}>
							<Text style={styles.providerName}>{food.name}</Text>
							<Pressable accessibilityRole="button" onPress={() => importProviderFood(food)} style={styles.buttonSmall}>
								<Text style={styles.buttonTextSmall}>Import</Text>
							</Pressable>
						</View>
					))}
				</View>
			)}
			<Text style={styles.sectionTitle}>Entries</Text>
			{busy ? <ActivityIndicator /> : entries.length === 0 ? <Text>No entries for this date.</Text> : entries.map((entry) => (
				<View key={entry.id} style={styles.entryCard}>
					<Text style={styles.entryName}>{entry.foodSnapshot.name ?? "Food"}</Text>
					<Text>{entry.mealCategory} · {entry.quantity} {entry.selectedUnit}</Text>
					<Text>{formatWholeNutrition(entry.computedNutrients.calories)} kcal · {formatWholeNutrition(entry.computedNutrients.proteinG)} g protein</Text>
					<Pressable accessibilityRole="button" onPress={() => void deleteEntry(entry.id)}><Text style={styles.danger}>Delete</Text></Pressable>
				</View>
			))}
			<Text style={styles.sectionTitle}>Favorites</Text>
			{favorites.length === 0 ? <Text>No favorites yet.</Text> : favorites.map((food) => (
				<View key={food.id} style={styles.entryCard}>
					<Text style={styles.entryName}>{food.name}</Text>
					<Pressable accessibilityRole="button" onPress={() => toggleFavorite(food.id)}><Text style={styles.danger}>Remove favorite</Text></Pressable>
				</View>
			))}
			<Text style={styles.sectionTitle}>Meal presets</Text>
			<TextInput accessibilityLabel="Preset name" placeholder="Preset name" style={styles.input} value={presetName} onChangeText={setPresetName} />
			<Pressable accessibilityRole="button" onPress={createPreset} style={styles.button}><Text style={styles.buttonText}>Create preset from selected food</Text></Pressable>
			{presets.length === 0 ? <Text>No presets yet.</Text> : presets.map((preset) => (
				<View key={preset.id} style={styles.entryCard}>
					<Text style={styles.entryName}>{preset.name}</Text>
					<Pressable accessibilityRole="button" onPress={() => logPreset(preset.id)} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Log preset</Text></Pressable>
				</View>
			))}
			<Pressable accessibilityRole="button" onPress={() => { if (foodId) void toggleFavorite(foodId); }} style={styles.buttonSmall}>
				<Text style={styles.buttonTextSmall}>{favorites.some((food) => food.id === foodId) ? "Unfavorite selected" : "Favorite selected"}</Text>
			</Pressable>
		</ScrollView>
	);
}

function WorkoutsScreen({ session }: { session: Session }) {
	const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
	const [routines, setRoutines] = useState<Routine[]>([]);
	const [history, setHistory] = useState<WorkoutSession[]>([]);
	const [selectedExerciseId, setSelectedExerciseId] = useState("");
	const [customName, setCustomName] = useState("");
	const [customMuscles, setCustomMuscles] = useState("");
	const [customInstructions, setCustomInstructions] = useState("");
	const [routineName, setRoutineName] = useState("");
	const [targetReps, setTargetReps] = useState("10");
	const [targetWeight, setTargetWeight] = useState("");
	const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
	const [performedReps, setPerformedReps] = useState("");
	const [performedWeight, setPerformedWeight] = useState("");
	const [busy, setBusy] = useState(false);
	const [records, setRecords] = useState<PersonalRecord[]>([]);
	const [massUnit, setMassUnit] = useState<"KG" | "LB">("KG");
	const [restSeconds, setRestSeconds] = useState(90);
	const [restRemaining, setRestRemaining] = useState(90);
	const [restRunning, setRestRunning] = useState(false);
	const [sessionNote, setSessionNote] = useState("");
	const [exerciseNotes, setExerciseNotes] = useState<Record<string, string>>({});

	const load = async () => {
		setBusy(true);
		try {
			const [exerciseList, routineList, sessionHistory, personalRecords, profile] = await Promise.all([
				apiRequest<WorkoutExercise[]>("/exercises", session.access_token),
				apiRequest<Routine[]>("/routines", session.access_token),
				apiRequest<WorkoutSession[]>("/workout-sessions", session.access_token),
				apiRequest<PersonalRecord[]>("/personal-records", session.access_token),
				apiRequest<Profile>("/profiles/me", session.access_token),
			]);
			setExercises(exerciseList);
			setRoutines(routineList);
			setHistory(sessionHistory);
			setRecords(personalRecords);
			setMassUnit(profile.massUnit);
			setRestSeconds(profile.restTimerSeconds);
			setRestRemaining(profile.restTimerSeconds);
			if (!selectedExerciseId && exerciseList.length > 0) setSelectedExerciseId(exerciseList[0].id);
		} catch (error) {
			Alert.alert("Workout error", error instanceof Error ? error.message : "Unable to load workouts.");
		} finally {
			setBusy(false);
		}
	};

	useEffect(() => { void load(); }, [session.access_token]);

	useEffect(() => {
		if (!restRunning) return;
		const interval = setInterval(() => {
			setRestRemaining((current) => {
				if (current <= 1) {
					setRestRunning(false);
					return 0;
				}
				return current - 1;
			});
		}, 1000);
		return () => clearInterval(interval);
	}, [restRunning]);

	const createExercise = async () => {
		try {
			const muscles = customMuscles.split(',').map((value) => value.trim()).filter(Boolean);
			await apiRequest("/exercises", session.access_token, {
				method: "POST",
				body: JSON.stringify({ name: customName, muscles, instructions: customInstructions }),
			});
			setCustomName(""); setCustomMuscles(""); setCustomInstructions("");
			await load();
		} catch (error) {
			Alert.alert("Exercise error", error instanceof Error ? error.message : "Unable to create exercise.");
		}
	};

	const createRoutine = async () => {
		if (!routineName.trim() || !selectedExerciseId) {
			Alert.alert("Routine needs a name and exercise", "Enter a routine name and select an exercise.");
			return;
		}
		try {
			const targetWeightKg = targetWeight
				? preferredToKilograms(Number(targetWeight), massUnit)
				: null;
			await apiRequest("/routines", session.access_token, {
				method: "POST",
				body: JSON.stringify({
					name: routineName,
					exercises: [{ exerciseId: selectedExerciseId, sets: [
						{ targetReps: Number(targetReps) || null, targetWeightKg },
						{ targetReps: Number(targetReps) || null, targetWeightKg },
						{ targetReps: Number(targetReps) || null, targetWeightKg },
					] }],
				}),
			});
			setRoutineName("");
			await load();
		} catch (error) {
			Alert.alert("Routine error", error instanceof Error ? error.message : "Unable to create routine.");
		}
	};

	const startSession = async (routineId?: string) => {
		try {
			const started = await apiRequest<WorkoutSession>("/workout-sessions", session.access_token, {
				method: "POST",
				body: JSON.stringify(routineId ? { routineId } : { name: "Workout", exercises: selectedExerciseId ? [{ exerciseId: selectedExerciseId }] : [] }),
			});
			setActiveSession(started);
		} catch (error) {
			Alert.alert("Session error", error instanceof Error ? error.message : "Unable to start workout.");
		}
	};

	const addSet = async (sessionExerciseId: string) => {
		try {
			const weightKg = performedWeight
				? preferredToKilograms(Number(performedWeight), massUnit)
				: null;
			await apiRequest(`/workout-sessions/exercises/${sessionExerciseId}/sets`, session.access_token, {
				method: "POST",
				body: JSON.stringify({ reps: performedReps ? Number(performedReps) : null, weightKg, completed: true }),
			});
			if (activeSession) {
				const refreshed = await apiRequest<WorkoutSession[]>("/workout-sessions", session.access_token).then((sessions) => sessions.find((item) => item.id === activeSession.id));
				if (refreshed) setActiveSession(refreshed);
			}
			setPerformedReps(""); setPerformedWeight("");
			setRestRemaining(restSeconds);
			setRestRunning(true);
		} catch (error) {
			Alert.alert("Set error", error instanceof Error ? error.message : "Unable to add set.");
		}
	};

	const completeSession = async () => {
		if (!activeSession) return;
		try {
			await apiRequest(`/workout-sessions/${activeSession.id}/complete`, session.access_token, { method: "POST" });
			setActiveSession(null);
			await load();
		} catch (error) {
			Alert.alert("Complete error", error instanceof Error ? error.message : "Unable to complete workout.");
		}
	};

	const saveSessionNote = async () => {
		if (!activeSession) return;
		await apiRequest(`/workout-sessions/${activeSession.id}/note`, session.access_token, {
			method: "PUT",
			body: JSON.stringify({ note: sessionNote.trim() || null }),
		});
	};

	const saveExerciseNote = async (sessionExerciseId: string) => {
		await apiRequest(`/workout-sessions/exercises/${sessionExerciseId}/note`, session.access_token, {
			method: "PUT",
			body: JSON.stringify({ note: exerciseNotes[sessionExerciseId]?.trim() || null }),
		});
	};

	return (
		<ScrollView contentContainerStyle={styles.screenScrollable}>
			<Text accessibilityRole="header" style={styles.title}>Workouts</Text>
			<Text style={styles.sectionTitle}>Exercise library</Text>
			{busy ? <ActivityIndicator /> : exercises.map((exercise) => (
				<Pressable key={exercise.id} accessibilityRole="button" onPress={() => setSelectedExerciseId(exercise.id)} style={[styles.entryCard, selectedExerciseId === exercise.id && styles.choiceActive]}>
					<Text style={styles.entryName}>{exercise.name}</Text>
					<Text>{exercise.muscles.join(', ')}</Text>
					<Text>{exercise.instructions}</Text>
				</Pressable>
			))}
			<Text style={styles.sectionTitle}>Custom exercise</Text>
			<TextInput accessibilityLabel="Exercise name" placeholder="Exercise name" style={styles.input} value={customName} onChangeText={setCustomName} />
			<TextInput accessibilityLabel="Target muscles" placeholder="Muscles (comma-separated)" style={styles.input} value={customMuscles} onChangeText={setCustomMuscles} />
			<TextInput accessibilityLabel="Instructions" placeholder="Instructions" style={styles.input} value={customInstructions} onChangeText={setCustomInstructions} />
			<Pressable accessibilityRole="button" onPress={createExercise} style={styles.button}><Text style={styles.buttonText}>Create exercise</Text></Pressable>
			<Text style={styles.sectionTitle}>Create routine</Text>
			<TextInput accessibilityLabel="Routine name" placeholder="Routine name" style={styles.input} value={routineName} onChangeText={setRoutineName} />
			<TextInput accessibilityLabel="Target reps" keyboardType="number-pad" placeholder="Target reps per set" style={styles.input} value={targetReps} onChangeText={setTargetReps} />
			<TextInput accessibilityLabel={`Target weight ${massUnit}`} keyboardType="decimal-pad" placeholder={`Target weight ${massUnit} (optional)`} style={styles.input} value={targetWeight} onChangeText={setTargetWeight} />
			<Pressable accessibilityRole="button" onPress={createRoutine} style={styles.button}><Text style={styles.buttonText}>Create 3-set routine</Text></Pressable>
			<Text style={styles.sectionTitle}>Routines</Text>
			{routines.map((routine) => (
				<View key={routine.id} style={styles.entryCard}>
					<Text style={styles.entryName}>{routine.name}</Text>
					<Pressable accessibilityRole="button" onPress={() => startSession(routine.id)} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Start routine</Text></Pressable>
				</View>
			))}
			<Pressable accessibilityRole="button" onPress={() => startSession()} style={styles.button}><Text style={styles.buttonText}>Start blank workout</Text></Pressable>
			{activeSession && (
				<View>
					<Text style={styles.sectionTitle}>{activeSession.name}</Text>
					<TextInput accessibilityLabel="Workout note" placeholder="Workout note" style={styles.input} value={sessionNote} onChangeText={setSessionNote} />
					<Pressable accessibilityRole="button" onPress={saveSessionNote} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Save workout note</Text></Pressable>
					{activeSession.exercises.map((exercise) => (
						<View key={exercise.id} style={styles.entryCard}>
							<Text style={styles.entryName}>{exercise.exerciseSnapshot.name}</Text>
							<TextInput accessibilityLabel="Performed reps" keyboardType="number-pad" placeholder="Reps" style={styles.input} value={performedReps} onChangeText={setPerformedReps} />
							<TextInput accessibilityLabel={`Performed weight ${massUnit}`} keyboardType="decimal-pad" placeholder={`Weight ${massUnit}`} style={styles.input} value={performedWeight} onChangeText={setPerformedWeight} />
							<TextInput
								accessibilityLabel="Exercise note"
								placeholder="Exercise note"
								style={styles.input}
								value={exerciseNotes[exercise.id] ?? ""}
								onChangeText={(value) => setExerciseNotes((current) => ({ ...current, [exercise.id]: value }))}
							/>
							<Pressable accessibilityRole="button" onPress={() => saveExerciseNote(exercise.id)} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Save exercise note</Text></Pressable>
							<Pressable accessibilityRole="button" onPress={() => addSet(exercise.id)} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Add set</Text></Pressable>
							{exercise.sets.map((set) => <Text key={set.id}>Set {set.setOrder + 1}: {set.reps ?? '—'} reps · {formatWorkoutWeight(set.weightKg, massUnit)} {massUnit}</Text>)}
						</View>
					))}
					<View style={styles.totalsCard}>
						<Text accessibilityRole="header">Rest timer</Text>
						<Text style={styles.title}>{restRemaining}s</Text>
						<Pressable accessibilityRole="button" onPress={() => { setRestRemaining(restSeconds); setRestRunning(true); }} style={styles.buttonSmall}><Text style={styles.buttonTextSmall}>Start / Restart</Text></Pressable>
						<Pressable accessibilityRole="button" onPress={() => setRestRunning(false)}><Text style={styles.link}>Pause</Text></Pressable>
						<Pressable accessibilityRole="button" onPress={() => { setRestRunning(false); setRestRemaining(restSeconds); }}><Text style={styles.link}>Reset</Text></Pressable>
					</View>
					<Pressable accessibilityRole="button" onPress={completeSession} style={styles.button}><Text style={styles.buttonText}>Complete workout</Text></Pressable>
				</View>
			)}
			<Text style={styles.sectionTitle}>Personal records</Text>
			{records.length === 0 ? <Text>No personal records yet.</Text> : records.map((record) => (
				<View key={record.exerciseId} style={styles.entryCard}>
					<Text style={styles.entryName}>{record.exerciseName}</Text>
					<Text>Max weight: {record.maxWeightKg === null ? '—' : `${formatWorkoutWeight(record.maxWeightKg, massUnit)} ${massUnit}`}</Text>
					<Text>Max reps: {record.maxReps === null ? '—' : `${record.maxReps}${record.maxRepsWeightKg === null ? '' : ` at ${formatWorkoutWeight(record.maxRepsWeightKg, massUnit)} ${massUnit}`}`}</Text>
					<Text>Estimated 1RM: {record.estimated1RmKg === null ? '—' : `${formatWorkoutWeight(record.estimated1RmKg, massUnit)} ${massUnit}`}</Text>
				</View>
			))}
			<Text style={styles.sectionTitle}>History</Text>
			{history.length === 0 ? <Text>No completed or active sessions.</Text> : history.map((item) => (
				<View key={item.id} style={styles.entryCard}>
					<Text style={styles.entryName}>{item.name}</Text>
					<Text>{item.endedAt ? 'Completed' : 'In progress'} · {item.startedAt}</Text>
					<Text>{item.exercises.length} exercise(s)</Text>
				</View>
			))}
		</ScrollView>
	);
}

function ProgressScreen({ session }: { session: Session }) {
	const [bodyWeights, setBodyWeights] = useState<Array<{ localDate: string; weightKg: string }>>([]);
	const [waterEntries, setWaterEntries] = useState<Array<{ localDate: string; amountMl: number }>>([]);
	const [workoutVolume, setWorkoutVolume] = useState<Array<{ date: string; volumeKg: number }>>([]);
	const [weight, setWeight] = useState("");
	const [water, setWater] = useState("250");
	const [localDate, setLocalDate] = useState(new Date().toISOString().slice(0, 10));
	const [massUnit, setMassUnit] = useState<"KG" | "LB">("KG");

	const load = async () => {
		const [progress, profile] = await Promise.all([
			apiRequest<{ bodyWeights: Array<{ localDate: string; weightKg: string }>; water: Array<{ localDate: string; amountMl: number }>; workoutVolume: Array<{ date: string; volumeKg: number }> }>("/tracking/progress", session.access_token),
			apiRequest<Profile>("/profiles/me", session.access_token),
		]);
		setBodyWeights(progress.bodyWeights);
		setWaterEntries(progress.water);
		setWorkoutVolume(progress.workoutVolume);
		setMassUnit(profile.massUnit);
	};

	useEffect(() => { void load(); }, [session.access_token]);

	const saveWeight = async () => {
		if (!weight) return;
		const weightKg = preferredToKilograms(Number(weight), massUnit);
		await apiRequest("/tracking/body-weight", session.access_token, { method: "POST", body: JSON.stringify({ localDate, weightKg }) });
		await load();
	};

	const saveWater = async () => {
		await apiRequest("/tracking/water", session.access_token, { method: "POST", body: JSON.stringify({ localDate, amountMl: Number(water) }) });
		await load();
	};

	const maxWeight = bodyWeights.reduce((max, entry) => Math.max(max, kilogramsToPreferred(Number(entry.weightKg), massUnit)), 0);
	const maxWater = waterEntries.reduce((max, entry) => Math.max(max, entry.amountMl), 0);
	const maxVolume = workoutVolume.reduce((max, entry) => Math.max(max, kilogramsToPreferred(entry.volumeKg, massUnit)), 0);

	return (
		<ScrollView contentContainerStyle={styles.screenScrollable}>
			<Text accessibilityRole="header" style={styles.title}>Progress</Text>
			<TextInput accessibilityLabel="Tracking date" style={styles.input} value={localDate} onChangeText={setLocalDate} />
			<TextInput accessibilityLabel={`Body weight ${massUnit}`} keyboardType="decimal-pad" placeholder={`Body weight ${massUnit}`} style={styles.input} value={weight} onChangeText={setWeight} />
			<Pressable accessibilityRole="button" onPress={saveWeight} style={styles.button}><Text style={styles.buttonText}>Save body weight</Text></Pressable>
			<TextInput accessibilityLabel="Water milliliters" keyboardType="number-pad" placeholder="Water ml" style={styles.input} value={water} onChangeText={setWater} />
			<Pressable accessibilityRole="button" onPress={saveWater} style={styles.button}><Text style={styles.buttonText}>Save water</Text></Pressable>

			<Text style={styles.sectionTitle}>Body weight</Text>
			{bodyWeights.length === 0 ? <Text>No weight entries.</Text> : bodyWeights.map((entry) => {
				const value = kilogramsToPreferred(Number(entry.weightKg), massUnit);
				return <View key={entry.localDate} style={styles.entryCard}><Text>{entry.localDate}: {value.toFixed(1)} {massUnit}</Text><View style={[styles.progressBar, { width: `${maxWeight ? (value / maxWeight) * 100 : 0}%` }]} /></View>;
			})}

			<Text style={styles.sectionTitle}>Water</Text>
			{waterEntries.length === 0 ? <Text>No water entries.</Text> : waterEntries.map((entry) => (
				<View key={entry.localDate} style={styles.entryCard}><Text>{entry.localDate}: {entry.amountMl} ml</Text><View style={[styles.progressBar, { width: `${maxWater ? (entry.amountMl / maxWater) * 100 : 0}%` }]} /></View>
			))}

			<Text style={styles.sectionTitle}>Workout volume</Text>
			{workoutVolume.length === 0 ? <Text>No completed workout volume.</Text> : workoutVolume.map((entry) => {
				const value = kilogramsToPreferred(entry.volumeKg, massUnit);
				return <View key={entry.date} style={styles.entryCard}><Text>{entry.date}: {value.toFixed(1)} {massUnit}</Text><View style={[styles.progressBar, { width: `${maxVolume ? (value / maxVolume) * 100 : 0}%` }]} /></View>;
			})}
		</ScrollView>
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
					<>
						<Stack.Screen name="Profile">
							{() => <ProfileScreen session={session} onSignOut={() => setSession(null)} />}
						</Stack.Screen>
						<Stack.Screen name="Diary">
							{() => <DiaryScreen session={session} />}
						</Stack.Screen>
						<Stack.Screen name="AddFood">
							{() => <AddFoodScreen session={session} />}
						</Stack.Screen>
						<Stack.Screen name="Workouts">
							{() => <WorkoutsScreen session={session} />}
						</Stack.Screen>
						<Stack.Screen name="Progress">
							{() => <ProgressScreen session={session} />}
						</Stack.Screen>
					</>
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
	screenScrollable: {
		flexGrow: 1,
		backgroundColor: "#fff",
		alignItems: "stretch",
		padding: 24,
	},
	totalsCard: {
		borderWidth: 1,
		borderColor: "#ddd",
		borderRadius: 10,
		padding: 12,
		marginBottom: 12,
		gap: 4,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: "700",
		marginVertical: 12,
	},
	entryCard: {
		borderWidth: 1,
		borderColor: "#ddd",
		borderRadius: 10,
		padding: 12,
		marginBottom: 10,
	},
	entryName: {
		fontSize: 16,
		fontWeight: "700",
	},
	providerCard: {
		borderWidth: 1,
		borderColor: "#ddd",
		borderRadius: 10,
		padding: 12,
		marginBottom: 10,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	providerName: {
		fontSize: 16,
		fontWeight: "700",
		flex: 1,
	},
	buttonSmall: {
		backgroundColor: "#174ea6",
		borderRadius: 8,
		paddingVertical: 8,
		paddingHorizontal: 12,
		marginLeft: 8,
	},
	buttonTextSmall: {
		color: "#fff",
		fontWeight: "700",
		fontSize: 14,
	},
	progressBar: {
		height: 8,
		backgroundColor: "#174ea6",
		borderRadius: 4,
		marginTop: 6,
	},
});

const KG_PER_LB = 0.45359237;

export function kilogramsToPreferred(value: number, unit: "KG" | "LB"): number {
	return unit === "LB" ? value / KG_PER_LB : value;
}

export function preferredToKilograms(value: number, unit: "KG" | "LB"): number {
	return unit === "LB" ? value * KG_PER_LB : value;
}

function formatWorkoutWeight(value: string | number | null | undefined, unit: "KG" | "LB"): string {
	if (value === null || value === undefined || value === "") return "—";
	const numeric = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(numeric)) return "—";
	const converted = kilogramsToPreferred(numeric, unit);
	return converted.toFixed(converted >= 100 ? 1 : 2).replace(/\.?0+$/, "");
}

export function formatWholeNutrition(value: string | number | null | undefined): string {
	if (value === null || value === undefined || value === "") return "—";
	const numeric = typeof value === "number" ? value : Number(value);
	return Number.isFinite(numeric) ? String(Math.round(numeric)) : "—";
}
