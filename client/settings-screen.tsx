import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useSettings } from "@getpaseo/plugin/client";
import {
  Icon,
  Loading,
  ScrollView,
  SettingsAction,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
  Shortcut,
  useToast,
} from "@getpaseo/plugin/client/ui";
import { StyleSheet, Text, View } from "react-native";
import {
  getBehaviorColor,
  PICKER_ACTION,
  SEND_BEHAVIORS,
} from "../shared/behaviors";
import {
  sendOptionsSettings,
  type DefaultMode,
  type SendOptionsSettings,
  type ToolbarStyle,
  type VisibilityMode,
} from "../shared/settings";

const TOOLBAR_STYLE_OPTIONS: readonly { label: string; value: ToolbarStyle }[] = [
  {
    label: "Send as dropdown (pick Steer / Queue / Interrupt to send)",
    value: "dropdown-send",
  },
  {
    label: "Mode dropdown + Send button",
    value: "dropdown-with-button",
  },
  {
    label: "Send Options picker button (opens modal with shortcuts & queue)",
    value: "picker-button",
  },
  {
    label: "Hidden (keyboard shortcuts & slash commands only)",
    value: "hidden",
  },
];

const DEFAULT_MODE_OPTIONS: readonly { label: string; value: DefaultMode }[] = [
  { label: "Steer", value: "steer" },
  { label: "Queue", value: "queue" },
  { label: "Interrupt", value: "interrupt" },
];

const VISIBILITY_OPTIONS: readonly { label: string; value: VisibilityMode }[] = [
  { label: "Always on agent tabs", value: "always" },
  { label: "Only while agent is running (or queue active)", value: "running" },
  { label: "When typing a draft or agent is running", value: "draft-or-running" },
];

export function SendOptionsSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(sendOptionsSettings);
  const toast = useToast();

  if (settings.status === "loading") {
    return <Loading />;
  }

  if (settings.status === "error") {
    return (
      <View
        style={[
          styles.centeredState,
          { backgroundColor: theme.colors.surface0 },
        ]}
      >
        <Text style={{ color: theme.colors.statusDanger }}>{settings.error}</Text>
      </View>
    );
  }

  if (settings.status === "invalid") {
    return (
      <ScrollView
        style={{ backgroundColor: theme.colors.surface0 }}
        contentContainerStyle={[
          styles.content,
          { padding: layout.compact ? 16 : 24 },
        ]}
      >
        <SettingsSection title="Invalid settings">
          <SettingsCard>
            <SettingsAction
              label="Settings data is invalid"
              hint={settings.error}
              actionLabel="Reset to defaults"
              disabled={settings.saving}
              onPress={() => {
                void settings.reset().then((ok) => {
                  if (ok) {
                    toast.show("Settings reset to defaults", { variant: "success" });
                  }
                });
              }}
            />
          </SettingsCard>
        </SettingsSection>
      </ScrollView>
    );
  }

  const { values, revision, saving, saveError } = settings;

  const patch = (partial: Partial<SendOptionsSettings>) => {
    const next: SendOptionsSettings = { ...values, ...partial };
    void settings.save(next, revision).then((ok) => {
      if (!ok && settings.saveError) {
        toast.error(settings.saveError);
      }
    });
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={[
        styles.content,
        { padding: layout.compact ? 16 : 24 },
      ]}
    >
      {saveError ? (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: theme.colors.surface1,
              borderColor: theme.colors.statusDanger,
            },
          ]}
        >
          <Text style={{ color: theme.colors.statusDanger }}>{saveError}</Text>
        </View>
      ) : null}

      <SettingsSection title="Composer toolbar">
        <SettingsCard>
          <SettingsSelect
            label="Control style"
            hint="Choose how Send Options appears inside the agent composer toolbar."
            value={values.toolbarStyle}
            options={TOOLBAR_STYLE_OPTIONS}
            disabled={saving}
            onValueChange={(toolbarStyle) => patch({ toolbarStyle })}
          />
          {values.toolbarStyle !== "hidden" ? (
            <>
              <SettingsSelect
                label="Default mode shown"
                hint="Mode and icon shown in the toolbar (match your Paseo Default send setting)."
                value={values.defaultMode}
                options={DEFAULT_MODE_OPTIONS}
                disabled={saving}
                onValueChange={(defaultMode) => patch({ defaultMode })}
              />
              <SettingsSelect
                label="Visibility"
                hint="Control when the Send Options control appears in the composer toolbar."
                value={values.visibility}
                options={VISIBILITY_OPTIONS}
                disabled={saving}
                onValueChange={(visibility) => patch({ visibility })}
              />
            </>
          ) : null}
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Send behavior">
        <SettingsCard>
          <SettingsSwitch
            label="Confirm before Interrupt"
            hint="Ask for confirmation before interrupting a running turn."
            value={values.confirmInterrupt}
            disabled={saving}
            onValueChange={(confirmInterrupt) => patch({ confirmInterrupt })}
          />
          <SettingsSwitch
            label="Show confirmation toast"
            hint="Display a brief toast after sending via Steer, Queue, or Interrupt."
            value={values.showConfirmationToast}
            disabled={saving}
            onValueChange={(showConfirmationToast) =>
              patch({ showConfirmationToast })
            }
          />
          <SettingsSwitch
            label="Keep composer focused after send"
            hint="Return cursor focus to the composer after sending with a control or shortcut."
            value={values.keepFocusAfterSend}
            disabled={saving}
            onValueChange={(keepFocusAfterSend) => patch({ keepFocusAfterSend })}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Keyboard shortcuts">
        <SettingsCard>
          {SEND_BEHAVIORS.map((behavior) => (
            <SettingsRow
              key={behavior.id}
              label={behavior.actionTitle}
              hint={behavior.runningHint}
            >
              <View style={styles.shortcutCell}>
                <Icon
                  name={behavior.icon}
                  size={15}
                  color={getBehaviorColor(theme, behavior.tone)}
                />
                <Shortcut action={behavior.actionId} />
              </View>
            </SettingsRow>
          ))}
          <SettingsRow
            label={PICKER_ACTION.title}
            hint="Opens the interactive picker modal with all send modes and queued messages."
          >
            <View style={styles.shortcutCell}>
              <Icon name="SendHorizontal" size={15} color={theme.colors.accent} />
              <Shortcut action={PICKER_ACTION.id} />
            </View>
          </SettingsRow>
          <SettingsRow
            label="Rebinding shortcuts"
            hint="All four actions are native Paseo actions. Change any binding in Settings → Shortcuts, or type /steer, /queue, or /interrupt in the composer."
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title="Reset">
        <SettingsCard>
          <SettingsAction
            label="Reset Send Options preferences"
            hint="Restores default composer toolbar, visibility, and confirmation settings."
            actionLabel="Reset"
            disabled={saving}
            onPress={() => {
              void settings.reset().then((ok) => {
                if (ok) {
                  toast.show("Send Options settings reset", { variant: "success" });
                }
              });
            }}
          />
        </SettingsCard>
      </SettingsSection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centeredState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    gap: 20,
    paddingBottom: 40,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  shortcutCell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
