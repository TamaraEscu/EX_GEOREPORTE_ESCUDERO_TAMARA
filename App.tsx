import React, { useState, useEffect, useRef } from "react";
import {
  Alert,
  Animated,
  BackHandler,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/Ionicons";
import { useNetworkState } from "expo-network";
import { logout as signOut } from "./auth";
import { Login, User } from "./Login";
import { Form } from "./Form";
import { storage, Report, blank, categories, states } from "./data";
import { s, Button, Badge, Options, teal, muted, ink, pale, Glyph } from "./ui";

export default function App() {
  const [user, enter] = useState<User>();
  const network = useNetworkState();
  const offline =
    network.isConnected === false || network.isInternetReachable === false;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.page}>
        <StatusBar barStyle="dark-content" />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {offline && (
            <Text
              style={{
                backgroundColor: "#ffe4c1",
                color: "#713900",
                padding: 10,
                textAlign: "center",
              }}
            >
              Sin conexión ·{" "}
              {user ? "Guardado local disponible" : "Conéctate para ingresar"}
            </Text>
          )}
          {user ? (
            <Home
              user={user}
              logout={() => {
                enter(undefined);
                void signOut();
              }}
              offline={offline}
            />
          ) : (
            <Login enter={enter} />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
type Route = "Reportes" | "Nuevo" | "Resumen" | `/reporte/${number}` | "Editar";
const tabs = [
  ["Reportes", "albums-outline"],
  ["Nuevo", "add-circle-outline"],
  ["Resumen", "stats-chart-outline"],
] as const;
function Home({
  user,
  logout,
  offline,
}: {
  user: User;
  logout: () => void;
  offline: boolean;
}) {
  const [route, navigate] = useState<Route>("Reportes");
  const [rows, setRows] = useState<Report[]>([]),
    [selected, select] = useState(0);
  const [query, search] = useState(""),
    [status, filter] = useState("Todos"),
    [category, choose] = useState("Todas");
  const [menu, show] = useState(false),
    [filters, expand] = useState(false),
    [loading, load] = useState(true),
    [failed, fail] = useState(false);
  const [notice, tell] = useState("");
  const slide = useRef(new Animated.Value(-330)).current;
  useEffect(() => {
    if (menu)
      Animated.timing(slide, {
        toValue: 0,
        duration: 210,
        useNativeDriver: true,
      }).start();
    else slide.setValue(-330);
  }, [menu]);
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx < -20 && Math.abs(g.dy) < 15,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -45) show(false);
      },
    }),
  ).current;
  function refresh() {
    load(true);
    try {
      setRows(storage.list(user.id));
      fail(false);
    } catch {
      fail(true);
    } finally {
      load(false);
    }
  }
  useEffect(refresh, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(""), 2600);
      return () => clearTimeout(t);
    }
  }, [notice]);
  const detail = route.startsWith("/reporte/");
  const item = rows.find(
    (r) => r.id === (detail ? Number(route.split("/")[2]) : selected),
  );
  function go(next: Route) {
    show(false);
    if (route === next) return;
    if (route === "Nuevo" || route === "Editar")
      Alert.alert(
        "¿Descartar los cambios?",
        "Los datos sin guardar se perderán.",
        [
          { text: "Continuar aquí" },
          {
            text: "Descartar",
            style: "destructive",
            onPress: () => navigate(next),
          },
        ],
      );
    else navigate(next);
  }
  function back() {
    go(route === "Editar" ? `/reporte/${selected}` : "Reportes");
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (route === "Reportes") return false;
      back();
      return true;
    });
    return () => sub.remove();
  });
  function reset(value = "Todos") {
    filter(value);
    choose("Todas");
    search("");
    expand(false);
  }
  function save(report: Report) {
    try {
      storage.save(user.id, report);
    } catch {
      Alert.alert(
        "No se pudo guardar",
        "Comprueba el espacio libre y vuelve a intentar.",
      );
      return false;
    }
    refresh();
    reset();
    navigate("Reportes");
    tell(report.id ? "Cambios guardados" : "Reporte creado");
    return true;
  }
  function remove(id: number) {
    Alert.alert(
      "¿Eliminar este reporte?",
      "Se eliminarán sus datos y su foto de este dispositivo.",
      [
        { text: "Cancelar" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            try {
              storage.remove(user.id, id);
              refresh();
              navigate("Reportes");
              tell("Reporte eliminado");
            } catch {
              Alert.alert("Error al eliminar", "Vuelve a intentar.");
            }
          },
        },
      ],
    );
  }
  const visible = rows.filter(
    (r) =>
      (status === "Todos" || r.status === status) &&
      (category === "Todas" || category === r.category) &&
      [r.title, r.description, r.category]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const form = route === "Nuevo" || route === "Editar";
  const returning = detail || form;
  const filtered = status !== "Todos" || category !== "Todas";
  return (
    <>
      <View
        style={[
          s.row,
          {
            paddingHorizontal: 12,
            paddingVertical: 6,
            backgroundColor: "white",
          },
        ]}
      >
        <Pressable
          accessibilityLabel={returning ? "Volver" : "Abrir menú"}
          accessibilityRole="button"
          onPress={() => (returning ? back() : show(true))}
          style={{ padding: 10 }}
        >
          <Icon
            name={returning ? "arrow-back" : "menu"}
            color={ink}
            size={26}
          />
        </Pressable>
        <Text style={[s.title, { fontSize: 21, flex: 1 }]}>GeoReporte</Text>
        <Text
          style={[
            s.badge,
            { alignSelf: "center", backgroundColor: pale, color: teal },
          ]}
        >
          {offline ? "Sin conexión" : "En línea"}
        </Text>
      </View>
      {route === "Reportes" && (
        <View style={{ flex: 1 }}>
          <View style={{ padding: 18, gap: 12 }}>
            <Text style={s.title}>
              Mis reportes{" "}
              <Text style={{ color: teal, fontSize: 19 }}>
                {visible.length}
              </Text>
            </Text>
            <View style={s.row}>
              <TextInput
                accessibilityLabel="Buscar reportes"
                placeholder="Buscar incidencias"
                placeholderTextColor={muted}
                value={query}
                onChangeText={search}
                style={[s.input, { flex: 1 }]}
              />
              <Button
                label={filters ? "Cerrar" : filtered ? "Filtrado" : "Filtros"}
                icon="options"
                secondary={!filtered}
                action={() => expand(!filters)}
              />
            </View>
            {filters && (
              <ScrollView
                style={{ maxHeight: 210 }}
                contentContainerStyle={{ gap: 8 }}
              >
                <Text style={s.label}>Estado</Text>
                <Options
                  values={["Todos", ...states]}
                  value={status}
                  change={filter}
                />
                <Text style={s.label}>Categoría</Text>
                <Options
                  values={["Todas", ...categories]}
                  value={category}
                  change={choose}
                />
              </ScrollView>
            )}
            {filtered && !filters && (
              <Pressable
                onPress={() => reset()}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Text style={s.label}>
                  {status} · {category} × Limpiar
                </Text>
              </Pressable>
            )}
          </View>
          <FlatList
            data={visible}
            refreshing={loading}
            onRefresh={refresh}
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingBottom: 95,
              gap: 12,
            }}
            keyExtractor={(r) => String(r.id)}
            ListEmptyComponent={
              <View
                style={[s.card, { alignItems: "center", paddingVertical: 32 }]}
              >
                <Icon name="file-tray-outline" size={46} color={teal} />
                <Text style={s.label}>
                  {failed
                    ? "Error de lectura"
                    : rows.length
                      ? "Sin coincidencias"
                      : "Aún no hay reportes"}
                </Text>
                <Text style={s.small}>
                  {rows.length
                    ? "Prueba otra búsqueda."
                    : "Aquí podrás consultar tus incidencias."}
                </Text>
                <Button
                  label={
                    failed
                      ? "Reintentar"
                      : rows.length
                        ? "Limpiar búsqueda"
                        : "Crear primer reporte"
                  }
                  action={() =>
                    failed ? refresh() : rows.length ? reset() : go("Nuevo")
                  }
                />
              </View>
            }
            renderItem={({ item: r }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  select(r.id);
                  go(`/reporte/${r.id}`);
                }}
                style={[s.card, s.row, { padding: 12 }]}
              >
                <Image
                  source={{ uri: r.photo }}
                  style={{ width: 76, height: 88, borderRadius: 12 }}
                />
                <View style={{ flex: 1, gap: 5 }}>
                  <Text numberOfLines={2} style={s.label}>
                    {r.title}
                  </Text>
                  <Text style={s.small}>
                    {r.category} · {r.priority}
                  </Text>
                  <Badge status={r.status} />
                </View>
                <Icon name="chevron-forward" size={18} color={muted} />
              </Pressable>
            )}
          />
          <Pressable
            accessibilityLabel="Nuevo reporte"
            accessibilityRole="button"
            onPress={() => go("Nuevo")}
            style={{
              position: "absolute",
              right: 21,
              bottom: 18,
              backgroundColor: teal,
              padding: 15,
              borderRadius: 32,
              elevation: 4,
            }}
          >
            <Icon name="add" size={28} color="white" />
          </Pressable>
        </View>
      )}
      {form && (
        <Form initial={route === "Editar" && item ? item : blank} save={save} />
      )}
      {detail && item && (
        <ScrollView contentContainerStyle={s.body}>
          <Badge status={item.status} />
          <Text style={s.title}>{item.title}</Text>
          <Text style={s.small}>
            {item.category} · Prioridad {item.priority.toLowerCase()} ·{" "}
            {new Date(item.date).toLocaleDateString("es-CL")}
          </Text>
          <Image
            resizeMode="contain"
            source={{ uri: item.photo }}
            style={s.photo}
          />
          <Text selectable style={{ fontSize: 17, lineHeight: 25, color: ink }}>
            {item.description}
          </Text>
          <View style={s.card}>
            <Text style={s.label}>Ubicación GPS</Text>
            <Text selectable style={s.small}>
              {item.location}
            </Text>
          </View>
          <Button
            icon="create-outline"
            label="Editar reporte"
            action={() => go("Editar")}
          />
          <Button
            danger
            icon="trash-outline"
            label="Eliminar"
            action={() => remove(item.id)}
          />
        </ScrollView>
      )}
      {route === "Resumen" && (
        <ScrollView contentContainerStyle={s.body}>
          <Text style={s.title}>Resumen</Text>
          <View style={[s.card, { backgroundColor: ink, padding: 24 }]}>
            <Text style={{ color: "white" }}>Reportes en este dispositivo</Text>
            <Text style={[s.title, { color: "white", fontSize: 42 }]}>
              {rows.length}
            </Text>
          </View>
          <Text style={s.label}>Ver por estado</Text>
          {states.map((v) => {
            const n = rows.filter((r) => r.status === v).length;
            return (
              <Pressable
                key={v}
                style={s.card}
                onPress={() => {
                  reset(v);
                  go("Reportes");
                }}
              >
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <Badge status={v} />
                  <Text style={s.label}>{n} ›</Text>
                </View>
                <View style={{ backgroundColor: pale, borderRadius: 5 }}>
                  <View
                    style={{
                      width: `${(100 * n) / (rows.length || 1)}%`,
                      backgroundColor: teal,
                      borderRadius: 5,
                      height: 7,
                    }}
                  />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {!!notice && (
        <Text
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: ink,
            color: "white",
            padding: 14,
            textAlign: "center",
          }}
        >
          {notice}
        </Text>
      )}
      {!returning && (
        <View style={[s.row, { backgroundColor: "white" }]}>
          {tabs.map(([v, icon]) => (
            <Pressable
              key={v}
              accessibilityRole="tab"
              accessibilityState={{ selected: route === v }}
              onPress={() => go(v)}
              style={{
                flex: 1,
                alignItems: "center",
                gap: 4,
                paddingVertical: 11,
                backgroundColor: route === v ? pale : "white",
              }}
            >
              <Icon name={icon} size={23} color={route === v ? teal : muted} />
              <Text
                style={{ color: route === v ? teal : muted, fontWeight: "600" }}
              >
                {v}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Modal transparent visible={menu} onRequestClose={() => show(false)}>
        <View style={{ flex: 1, backgroundColor: "#10273977" }}>
          <Pressable
            accessibilityLabel="Cerrar menú"
            onPress={() => show(false)}
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
          <Animated.View
            {...swipe.panHandlers}
            style={{
              transform: [{ translateX: slide }],
              backgroundColor: "white",
              width: "82%",
              maxWidth: 330,
              flex: 1,
            }}
          >
            <ScrollView contentContainerStyle={[s.body, { paddingTop: 64 }]}>
              <Text style={s.title}>GeoReporte</Text>
              <Text style={s.small}>
                {user.name} · {rows.length} reportes locales
              </Text>
              <Text style={s.label}>Filtros rápidos</Text>
              {["Todos", ...states].map((v) => (
                <Button
                  key={v}
                  label={v}
                  secondary
                  action={() => {
                    reset(v);
                    go("Reportes");
                  }}
                />
              ))}
              <Button label="Cerrar menú" action={() => show(false)} />
              <Button label="Cerrar sesión" danger action={logout} />
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}
