{
  description = "Interactive homelab service topology navigation UI";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = nixpkgs.lib.genAttrs systems;
      mkPackage =
        pkgs:
        pkgs.stdenvNoCC.mkDerivation (finalAttrs: {
          pname = "nav-ui";
          version = "0.1.0";
          src = ./.;

          pnpmDeps = pkgs.fetchPnpmDeps {
            inherit (finalAttrs) pname version src;
            fetcherVersion = 5;
            hash = "sha256-uX7QgTOz90ljpDgd9sPabGhEs0AqSp+8JhyxkTG/s1c=";
          };

          nativeBuildInputs = [
            pkgs.nodejs
            pkgs.pnpm
            pkgs.pnpmConfigHook
          ];

          doCheck = true;

          buildPhase = ''
            runHook preBuild
            pnpm build
            runHook postBuild
          '';

          checkPhase = ''
            runHook preCheck
            pnpm test
            runHook postCheck
          '';

          installPhase = ''
            runHook preInstall
            mkdir -p "$out"
            cp -r dist/. "$out/"
            runHook postInstall
          '';

          meta = {
            description = "Interactive homelab service topology navigation UI built with Vite, React Flow, and ELK.js";
            license = pkgs.lib.licenses.mit;
            platforms = systems;
          };
        });
    in
    {
      overlays.default = final: _prev: {
        nav-ui = mkPackage final;
      };

      packages = forAllSystems (
        system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          pkg = mkPackage pkgs;
        in
        {
          nav-ui = pkg;
          default = pkg;
        }
      );

      checks = forAllSystems (system: {
        nav-ui = self.packages.${system}.default;
      });

      devShells = forAllSystems (
        system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        {
          default = pkgs.mkShellNoCC {
            packages = [
              pkgs.nodejs
              pkgs.pnpm
            ];
          };
        }
      );
    };
}
