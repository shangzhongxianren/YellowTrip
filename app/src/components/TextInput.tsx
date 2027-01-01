import React from "react";
import {
  Platform,
  TextInput as NativeInput,
  type TextInputProps,
} from "react-native";
import { yellow } from "../hooks/useUI";

export type TextInput = NativeInput;

// iOS shares its caret tint with selection. Android exposes separate colors.
const caret =
  Platform.OS === "web"
    ? ({ caretColor: yellow } as TextInputProps["style"])
    : undefined;

export const TextInput = React.forwardRef<NativeInput, TextInputProps>(
  function TextInput({ style, ...props }, ref) {
    return (
      <NativeInput
        {...props}
        ref={ref}
        cursorColor={yellow}
        selectionHandleColor={yellow}
        selectionColor={Platform.OS === "android" ? yellow + "66" : yellow}
        style={caret ? [style, caret] : style}
      />
    );
  },
);
