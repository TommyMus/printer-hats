# Build, test and package Printer Hats.
#
#   make core      fetch the pinned Prusa Connect checkout into .core/ and build
#                  the two libraries the module builds against
#   make check     everything CI runs: lint, formatting, types, the tests in
#                  Chromium, and the build
#   make release   the release directory the marketplace takes, in release/
#   make clean     remove everything a build wrote
#
# Printer Hats is a browser bundle with no server process, so there is no Go
# here. Until the @prusa npm packages are published, the bundle builds against
# a checkout of Prusa Connect at CORE_REF. Raise CORE_REF to build against a
# newer core, and raise `require.core` in module.yaml with it.

CORE_REPO ?= https://github.com/prusa3d/prusa-connect.git
CORE_REF ?= v0.1.0-beta.2
CORE := .core

NAME := $(shell sed -n 's/^name:[[:space:]]*//p' module.yaml | head -1)
VERSION := $(shell sed -n 's/^version:[[:space:]]*//p' module.yaml | head -1)

RELEASE := release
export CI ?= true

.PHONY: core check ui-check ui-build release clean

# The checkout is cloned once. To move to another CORE_REF, `rm -rf .core`
# first.
$(CORE)/.git:
	git -c advice.detachedHead=false clone --quiet --depth 1 --branch $(CORE_REF) $(CORE_REPO) $(CORE)

# The component library ships the Vite configuration the bundle builds with,
# through its `build` export, which points at the library's dist.
$(CORE)/packages/svelte/dist/build/module.js: | $(CORE)/.git
	cd $(CORE)/packages/svelte && pnpm install --frozen-lockfile
	cd $(CORE)/packages/svelte && pnpm run build

$(CORE)/packages/typescript/dist/index.js: | $(CORE)/.git
	cd $(CORE)/packages/typescript && pnpm install --frozen-lockfile
	cd $(CORE)/packages/typescript && pnpm run build

core: $(CORE)/packages/svelte/dist/build/module.js $(CORE)/packages/typescript/dist/index.js

ui/node_modules/.modules.yaml: ui/package.json ui/pnpm-lock.yaml | core
	cd ui && pnpm install --frozen-lockfile

check: ui-check

# The tests run in a real Chromium, which Playwright fetches once.
ui-check: ui/node_modules/.modules.yaml
	cd ui && pnpm exec playwright install chromium
	cd ui && pnpm run check
	cd ui && pnpm run build

ui-build: ui/node_modules/.modules.yaml
	cd ui && pnpm run build

# ui/dist is already the release layout: module.yaml at its root and the
# bundle under ui/.
release: ui-build
	rm -rf $(RELEASE)
	cp -R ui/dist $(RELEASE)
	cp LICENSE README.md CHANGELOG.md $(RELEASE)/
	@echo "$(NAME) $(VERSION) is in $(RELEASE)/"

clean:
	rm -rf $(RELEASE) ui/dist ui/node_modules
