import React, { useRef, useState } from "react";
import { ScrollView, Text, View, ActivityIndicator } from "react-native";
import { s, Button, Field, teal } from "./ui";
import { access } from "./auth";
export type User = { id: string; name: string };
export function Login({ enter }: { enter: (user: User) => void }) {
  const [register, toggle] = useState(false),
    [name, setName] = useState(""),
    [pass, setPass] = useState("");
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [message, inform] = useState("");
  const lock = useRef(false);
  async function go() {
    if (lock.current) return;
    inform("");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(name.trim()))
      return warn("Escribe un correo electrónico válido.");
    if (!pass || (register && pass.length < 8))
      return warn(
        register
          ? "Usa al menos 8 caracteres para la clave."
          : "Escribe tu clave.",
      );
    lock.current = true;
    wait(true);
    warn("");
    try {
      const user = await access(name.trim(), pass, register);
      if (user) enter(user);
      else {
        toggle(false);
        setPass("");
        inform("Revisa tu correo y confirma la cuenta antes de ingresar.");
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "Vuelve a intentar.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        s.body,
        { flexGrow: 1, justifyContent: "center", paddingBottom: 40 },
      ]}
    >
      <Text style={[s.title, { color: teal, fontSize: 36 }]}>GeoReporte</Text>
      <Text style={[s.small, { marginBottom: 12 }]}>
        Registra y sigue las incidencias de tu barrio.
      </Text>
      <View style={[s.card, { gap: 18, padding: 20 }]}>
        <Text style={[s.title, { fontSize: 23 }]}>
          {register ? "Crear cuenta" : "Iniciar sesión"}
        </Text>
        <Field
          label="Correo electrónico"
          keyboardType="email-address"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          value={name}
          onChangeText={setName}
          placeholder="nombre@ejemplo.cl"
        />
        <Field
          label="Clave"
          secureTextEntry
          autoCapitalize="none"
          value={pass}
          onChangeText={setPass}
          placeholder="Mínimo 8 caracteres"
          onSubmitEditing={go}
        />
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={s.small}>
            {message}
          </Text>
        )}
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={s.error}>
            {error}
          </Text>
        )}
        {busy && <ActivityIndicator color={teal} />}
        <Button
          label={register ? "Registrarme" : "Ingresar"}
          disabled={busy}
          action={go}
        />
        <Button
          secondary
          label={register ? "Ya tengo cuenta" : "Crear cuenta"}
          disabled={busy}
          action={() => {
            toggle(!register);
            inform("");
            warn("");
            setPass("");
          }}
        />
      </View>
      <Text style={s.small}>
        Necesitas conexión para acceder. Tus reportes y fotos se guardan solo en
        este dispositivo.
      </Text>
    </ScrollView>
  );
}
