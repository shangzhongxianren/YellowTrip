import "react-native-gesture-handler";
import "react-native-reanimated";
import "./global.css";
import { registerRootComponent } from "expo";
import App from "./App";
import { monitored } from "./src/monitoring/sentry";
registerRootComponent(monitored(App));
