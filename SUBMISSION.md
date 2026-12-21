# Submission

**Name:** Dhruv Patel

**Roughly how long you spent:** Around 1 hours and 15 mins

---

### 1. What did you choose *not* to show, and why?

In the default grid view, I kept **serial number, MAC address, and firmware** tucked behind a per-card `Details` toggle instead of putting all 14 backend fields on every card. When an operator is scanning 25–75 devices, those low-level hardware fields mostly add visual noise—whereas status, nickname, IP, group, device kind, model, auth state, and last-seen time are what help you spot issues quickly. Anyone who needs the technical fields can still expand `Details` or switch to the compact **Table** view.

I also avoided showing broken `<img>` elements when `snapshot` is false/missing (or fails to load), falling back to a clean placeholder instead, and replaced raw epoch millisecond timestamps with relative time (`Just now`, `2m ago`, etc.).

### 2. What's the worst thing about your submission?

A few real-world operator workflows are still missing or basic:
- **No pagination** if a venue sweep ever grew well beyond 75 devices.
- **Snapshot text overlap** on long nicknames—the mock snapshot images have text rendered in the bottom-left corner, which can crowd the card visually on very long names.
- **Auth failure feedback is modal-only**: failed login attempts show an inline error in `LoginModal`, but I didn't fake client-side `authState: 'failed'` overrides since the locked backend doesn't always persist failed attempts as `'failed'` across refreshes.
- **No keyboard focus trap** inside the native `<dialog open>` modal beyond `Escape` to close and form submission via `Enter`.

### 3. What surprised you in the data?

- **Duplicate IPs and nicknames**: `192.168.1.42` showed up for both *Gym North* and *Gym South*, and *Stage Left* appeared on multiple IPs—so keying React state strictly on `device.id` and keeping IP visible alongside the name mattered.
- **Non-camera devices in the sweep**: things like an `HP OfficeJet Pro 9015e` (`kind: "printer"`) and `dana's-macbook-pro` (`kind: "unknown"`), plus unnamed devices with missing model/serial/MAC fields (like `192.168.1.64`).
- **Very long operator notes in nicknames**: e.g. `"Sanctuary Rear Balcony Wide Shot — DO NOT MOVE"`, which wrecked the original table layout and needed clean 2-line wrapping on cards rather than single-line truncation that would hide the warning.
- **Mixed types & missing fields**: `serial` arriving as either a number or string, `nickname`/`group` being null or blank, and `favorite: true` on offline devices.

---

### Anything else you want us to know

Styles are separated into `src/App.css` alongside the minimal Tailwind v4 base in `src/index.css`.
