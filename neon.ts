import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Object storage buckets (branch with the database)
  buckets: {
    "replypilot-uploads": { access: "private" },
  },
  // Declare your Neon services here
  preview: {
    realtime: true,
  },
  auth: false,
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
