import { createTheme } from "@mui/material/styles";
import { RouterLink } from "./router-link";

/** Colours that MUI has no name for live in globals.css, for both schemes. */
const v = {
  primary: "var(--mui-palette-primary-main)",
  primarySoft: "var(--mui-palette-primary-light)",
  errorSoft: "var(--mui-palette-error-light)",
  successSoft: "var(--mui-palette-success-light)",
  ink: "var(--mui-palette-text-primary)",
  muted: "var(--mui-palette-text-secondary)",
  surface: "var(--mui-palette-background-paper)",
  canvas: "var(--mui-palette-background-default)",
  divider: "var(--mui-palette-divider)",
  fill: "var(--app-fill)",
  field: "var(--app-field)",
  shadow: "var(--app-card-shadow)",
};

const light = {
  primary: { main: "#1961d4", dark: "#2141a8", light: "#e0eeff", contrastText: "#ffffff" },
  error: { main: "#be2323", dark: "#971b1b", light: "#ffe8e8", contrastText: "#ffffff" },
  success: { main: "#1a763f", light: "#daf7e3", contrastText: "#ffffff" },
  info: { main: "#1961d4", light: "#e0eeff", contrastText: "#ffffff" },
  warning: { main: "#8d5406", light: "#ffeecf", contrastText: "#ffffff" },
  text: { primary: "#141d2d", secondary: "#5b6472" },
  background: { default: "#f4f8fc", paper: "#ffffff" },
  divider: "#dde2ea",
};

const dark = {
  primary: { main: "#7db8ff", dark: "#aed5ff", light: "#1b3259", contrastText: "#0c1628" },
  error: { main: "#fc918e", dark: "#ffb3b0", light: "#4e2020", contrastText: "#0c1628" },
  success: { main: "#72d699", light: "#153524", contrastText: "#0c1628" },
  info: { main: "#7db8ff", light: "#1b3259", contrastText: "#0c1628" },
  warning: { main: "#f2bd68", light: "#432e14", contrastText: "#0c1628" },
  text: { primary: "#ebeff4", secondary: "#a2acb9" },
  background: { default: "#0b1017", paper: "#131a24" },
  divider: "#2c333f",
};

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: { light: { palette: light }, dark: { palette: dark } },
  breakpoints: { values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 } },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "var(--font-jakarta), system-ui, sans-serif",
    h1: { fontFamily: "var(--font-bricolage), system-ui, sans-serif", fontSize: "1.625rem", lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.02em", "@media (min-width: 768px)": { fontSize: "2.125rem" } },
    h2: { fontFamily: "var(--font-bricolage), system-ui, sans-serif", fontSize: "1.1875rem", lineHeight: 1.35, fontWeight: 600, letterSpacing: "-0.01em" },
    h3: { fontSize: "1rem", lineHeight: 1.5, fontWeight: 600, letterSpacing: 0 },
    body1: { fontSize: "0.9375rem", lineHeight: 1.55, letterSpacing: 0 },
    body2: { fontSize: "0.875rem", lineHeight: 1.5, letterSpacing: 0 },
    caption: { fontSize: "0.8125rem", lineHeight: 1.4, letterSpacing: 0 },
    button: { fontSize: "0.875rem", fontWeight: 600, letterSpacing: 0, textTransform: "none" },
  },
  components: {
    MuiButtonBase: {
      defaultProps: { disableRipple: true, LinkComponent: RouterLink },
      styleOverrides: { root: { "&.Mui-focusVisible": { outline: `2px solid ${v.primary}`, outlineOffset: 2 } } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 40,
          padding: "8px 18px",
          borderRadius: 999,
          lineHeight: 1.3,
          gap: 8,
          variants: [
            { props: { variant: "outlined" }, style: { border: 0, backgroundColor: v.fill, color: v.ink, "&:hover": { border: 0, backgroundColor: v.divider } } },
            { props: { variant: "outlined", disabled: true }, style: { border: 0 } },
            { props: { variant: "text" }, style: { padding: "8px 12px", "&:hover": { backgroundColor: v.primarySoft } } },
            { props: { variant: "text", color: "error" }, style: { "&:hover": { backgroundColor: v.errorSoft } } },
          ],
        },
        startIcon: { margin: 0 },
        endIcon: { margin: 0 },
      },
    },
    MuiIconButton: { styleOverrides: { root: { width: 40, height: 40, color: v.muted, "&:hover": { backgroundColor: v.fill, color: v.ink } } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none" }, outlined: { border: 0, borderRadius: 20, boxShadow: v.shadow } } },
    MuiMenu: { defaultProps: { slotProps: { paper: { elevation: 6 } } }, styleOverrides: { paper: { backgroundColor: "var(--app-overlay)", borderRadius: 16, marginTop: 6 }, list: { padding: 6 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 42, borderRadius: 10, gap: 2, fontSize: "0.9375rem" } } },
    MuiBackdrop: { styleOverrides: { root: { variants: [{ props: { invisible: false }, style: { backgroundColor: "rgb(12 20 34 / 0.45)" } }] } } },
    MuiDialog: { defaultProps: { slotProps: { paper: { elevation: 12 } } }, styleOverrides: { paper: { backgroundColor: "var(--app-overlay)", borderRadius: 24, margin: 16, width: "calc(100% - 32px)" } } },
    MuiFormControl: { styleOverrides: { root: { gap: 6 } } },
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: {
          position: "static",
          transform: "none",
          maxWidth: "none",
          overflow: "visible",
          whiteSpace: "normal",
          fontSize: "0.875rem",
          fontWeight: 600,
          lineHeight: 1.4,
          color: v.ink,
          "&.Mui-focused": { color: v.ink },
        },
      },
    },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          backgroundColor: v.surface,
          borderRadius: 12,
          "&:hover:not(.Mui-error, .Mui-focused, .Mui-disabled) .MuiOutlinedInput-notchedOutline": { borderColor: v.muted },
          "&.Mui-disabled": { backgroundColor: v.canvas },
        },
        notchedOutline: { top: 0, borderColor: v.field, "& legend": { display: "none" } },
        input: { "&::placeholder": { color: v.muted, opacity: 0.85 } },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { fontSize: "0.8125rem", margin: 0 } } },
    MuiCheckbox: { styleOverrides: { root: { color: v.muted } } },
    MuiToggleButtonGroup: { styleOverrides: { root: { alignSelf: "flex-start", maxWidth: "100%", overflowX: "auto", padding: 4, gap: 2, borderRadius: 999, backgroundColor: v.fill } } },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          minHeight: 36,
          whiteSpace: "nowrap",
          flexShrink: 0,
          padding: "4px 16px",
          border: 0,
          borderRadius: "999px !important",
          color: v.muted,
          "&:hover": { color: v.ink, backgroundColor: "transparent" },
          "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: "var(--app-raised)", color: v.ink, boxShadow: v.shadow },
        },
      },
    },
    MuiLinearProgress: { styleOverrides: { root: { height: 8, borderRadius: 999, backgroundColor: v.fill }, bar: { borderRadius: 999 } } },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          alignItems: "center",
          color: v.ink,
          variants: [
            { props: { severity: "success" }, style: { backgroundColor: v.successSoft } },
            { props: { severity: "error" }, style: { backgroundColor: v.errorSoft } },
            { props: { severity: "info" }, style: { backgroundColor: v.primarySoft } },
          ],
        },
      },
    },
  },
});
