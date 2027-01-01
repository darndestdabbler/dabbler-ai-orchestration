// What bootstrap/detect.ts declares for a repository it finds.

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parse as parseYaml } from "yaml";

import { detectEcosystems, frameworkCompile, frameworkProjects, readPosture, renderProjectConfig } from "../src/bootstrap/detect.ts";
import { loadSelectionConfig, selectTests } from "../src/checks.ts";
import { loadControlsChecked } from "../src/facts.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const SDK = '<Project Sdk="Microsoft.NET.Sdk"></Project>\n';
const CLASSIC = (body: string): string =>
  `<?xml version="1.0" encoding="utf-8"?>\n<Project ToolsVersion="15.0" xmlns="http://schemas.microsoft.com/developer/msbuild/2003">${body}</Project>\n`;

describe("detectEcosystems", () => {
  it("declares a .NET solution's own root as its test root, so a test project at the root is claimed", () => {
    // A field report: `X.Tests/` beside `X/`, under a declared `tests` root,
    // had named tests selected for none of its projects.
    const project = tempDir("detect-");
    seed(project, { "Acme.sln": "\n", "Acme.Tests/Acme.Tests.csproj": SDK });
    const dotnet = detectEcosystems(project)[0];
    assert.equal(dotnet?.key, "dotnet");
    assert.deepEqual(dotnet?.testRoots, ["."]);
  });

  it("names a solution file below the root in the suite it declares", () => {
    const project = tempDir("detect-");
    seed(project, { "src/Thing.sln": "\n", "src/Thing.Web/Thing.Web.csproj": SDK });
    const dotnet = detectEcosystems(project).find((eco) => eco.key === "dotnet");
    assert.equal(dotnet?.command, "dotnet test src/Thing.sln");
    assert.equal(dotnet?.select, "dotnet test src/Thing.sln --filter {names}");
  });

  it("declares a non-SDK solution's MSBuild compile control and its vstest suite over the assembly each test project builds", () => {
    const project = tempDir("detect-");
    seed(project, {
      "Thing.sln": "\n",
      "Thing.Web/Thing.Web.csproj": CLASSIC(""),
      "Thing.Tests/Thing.Tests.csproj": CLASSIC(
        "<PropertyGroup><AssemblyName>Acme.Thing.Tests</AssemblyName></PropertyGroup>" +
          `<PropertyGroup Condition=" '$(Configuration)|$(Platform)' == 'Debug|AnyCPU' "><OutputPath>out\\Debug\\</OutputPath></PropertyGroup>`,
      ),
      "Thing.Tests/packages.config": '<packages><package id="xunit.runner.visualstudio" version="2.4.5" /></packages>\n',
    });
    assert.deepEqual(frameworkProjects(project), ["Thing.Tests/Thing.Tests.csproj", "Thing.Web/Thing.Web.csproj"]);
    const config = parseYaml(renderProjectConfig(detectEcosystems(project), frameworkCompile(project)), { version: "1.1" }) as {
      testing: { suites: Array<Record<string, unknown>>; controls: Array<Record<string, unknown>> };
    };
    assert.deepEqual(loadControlsChecked(config).errors, [], "the control loader reads what bootstrap writes");
    assert.deepEqual(config.testing.controls, [
      {
        kind: "compile",
        command: '{msbuild} "Thing.sln" /restore /t:Build /p:RestorePackagesConfig=true /p:Configuration=Debug /v:minimal /nologo',
        required: true,
      },
    ]);
    const [suite] = config.testing.suites;
    assert.equal(suite?.["name"], "dotnet-framework");
    assert.equal(suite?.["command"], '{vstest} "Thing.Tests\\out\\Debug\\Acme.Thing.Tests.dll" "/logger:console;verbosity=minimal"');
    assert.match(String(suite?.["select"]), /\/TestCaseFilter:FullyQualifiedName~\{names\}$/);
    assert.equal(suite?.["select_separator"], "|FullyQualifiedName~");
  });

  it("leaves out of the vstest suite a test project vstest cannot discover, naming it", () => {
    // A framework package with no adapter, and Fixie restored by PackageReference
    // into the per-user NuGet folder: vstest would run either and find nothing.
    const project = tempDir("detect-");
    seed(project, {
      "Thing.sln": "\n",
      "Thing.Tests/Thing.Tests.csproj": CLASSIC(""),
      "Thing.Tests/packages.config": '<packages><package id="NUnit3TestAdapter" version="4.5.0" /></packages>\n',
      "Bare.Tests/Bare.Tests.csproj": CLASSIC(""),
      "Bare.Tests/packages.config": '<packages><package id="xunit" version="2.4.2" /></packages>\n',
      "Fix.Tests/Fix.Tests.csproj": CLASSIC('<ItemGroup><PackageReference Include="Fixie" Version="1.0.2" /></ItemGroup>'),
      "Legacy.Tests/Legacy.Tests.csproj": CLASSIC('<ItemGroup><Reference Include="Microsoft.VisualStudio.QualityTools.UnitTestFramework" /></ItemGroup>'),
    });
    const [suite] = detectEcosystems(project);
    assert.equal(suite?.command, '{vstest} "Thing.Tests\\bin\\Debug\\Thing.Tests.dll" "/logger:console;verbosity=minimal"');
    assert.equal(
      suite?.comment,
      "Bare.Tests/Bare.Tests.csproj, Fix.Tests/Fix.Tests.csproj, Legacy.Tests/Legacy.Tests.csproj carry no vstest adapter and no Fixie console in packages\\, so no suite runs them",
    );
  });

  it("declares a Fixie 1 test project's own console runner, run whole, and says why", () => {
    const project = tempDir("detect-");
    seed(project, {
      "Thing.sln": "\n",
      "Thing.Tests/Thing.Tests.csproj": CLASSIC(""),
      "Thing.Tests/packages.config": '<packages><package id="Fixie" version="1.0.2" targetFramework="net45" /></packages>\n',
    });
    const [fixie] = detectEcosystems(project);
    assert.equal(fixie?.command, '"packages\\Fixie.1.0.2\\lib\\net45\\Fixie.Console.exe" "Thing.Tests\\bin\\Debug\\Thing.Tests.dll"');
    assert.equal(fixie?.runsWhole, true);
    assert.equal(fixie?.select, undefined);
    assert.match(renderProjectConfig(detectEcosystems(project)), /# Fixie 1 runs under its own console, which vstest cannot drive/);
  });

  it("names a Java source file's tests in the singular and the plural", () => {
    const project = tempDir("detect-");
    seed(project, {
      "pom.xml": "<project/>\n",
      "src/main/java/acme/FooService.java": "class FooService {}\n",
      "src/test/java/acme/FooServiceTest.java": "class FooServiceTest {}\n",
      "src/test/java/acme/FooServiceTests.java": "class FooServiceTests {}\n",
    });
    const config = parseYaml(renderProjectConfig(detectEcosystems(project)), { version: "1.1" });
    const selection = loadSelectionConfig(config);
    assert.deepEqual(selection.errors, []);
    const selected = selectTests(project, ["src/main/java/acme/FooService.java"], selection.config);
    assert.deepEqual([...selected.testPaths].sort(), [
      "src/test/java/acme/FooServiceTest.java",
      "src/test/java/acme/FooServiceTests.java",
    ]);
  });

  it("reads a repository holding only a solution that lists no project as building nothing, and as greenfield", () => {
    // GitHub issue 15: Visual Studio's `<Solution />` in a new repository
    // asked session 1's plan for a suite its own section forbids.
    const project = tempDir("detect-");
    // A `.sln` writes a solution folder as a `Project(...)` entry, and a
    // folder is not a project.
    const folder =
      'Project("{2150E333-8FDC-42A3-9474-1A3956D46DE8}") = "Solution Items", "Solution Items", "{1}"\nEndProject\n';
    seed(project, { "Acme.slnx": "<Solution />\n", "src/Old.sln": `\n${folder}Global\nEndGlobal\n`, "README.md": "# Acme\n" });
    assert.deepEqual(detectEcosystems(project), []);
    const restore = gitAnswers([[["ls-files"], { stdout: "Acme.slnx\0src/Old.sln\0README.md\0" }]]);
    try {
      assert.equal(readPosture(project).posture, "greenfield");
    } finally {
      restore();
    }
  });

  it("reads a solution listing a website, named by its folder, as .NET code", () => {
    const project = tempDir("detect-");
    seed(project, {
      "Site.sln": 'Project("{E24C65DC-7377-472B-9ABA-BC803B73C61A}") = "Site", "Site\\", "{1}"\nEndProject\n',
    });
    assert.equal(detectEcosystems(project)[0]?.key, "dotnet");
  });

  it("reads a solution that lists a project as .NET code, with no project file near the root", () => {
    const project = tempDir("detect-");
    seed(project, { "Acme.slnx": '<Solution>\n  <Project Path="deep/er/still/Acme/Acme.csproj" />\n</Solution>\n' });
    assert.equal(detectEcosystems(project)[0]?.command, "dotnet test");
    const restore = gitAnswers([[["ls-files"], { stdout: "Acme.slnx\0" }]]);
    try {
      assert.equal(readPosture(project).posture, "maintenance");
    } finally {
      restore();
    }
  });

  it("reads a repository with source on disk and nothing tracked yet as maintenance", () => {
    // GitHub issue 29: after `git init` and before the first commit, one
    // holding a solution and nine projects was stamped greenfield.
    const project = tempDir("detect-");
    seed(project, {
      "Acme.slnx": '<Solution>\n  <Project Path="Acme/Acme.csproj" />\n</Solution>\n',
      "Acme/Acme.csproj": '<Project Sdk="Microsoft.NET.Sdk"/>\n',
      "Acme/Widget.cs": "class Widget {}\n",
    });
    const restore = gitAnswers([[["ls-files"], { stdout: "" }]]);
    try {
      const reading = readPosture(project);
      assert.equal(reading.posture, "maintenance");
      assert.match(reading.reason, /^nothing tracked yet, and 3 source or build file\(s\) on disk/);
    } finally {
      restore();
    }
  });

  it("reads a repository tracking only a PowerShell script, or only an HTML page, as maintenance", () => {
    for (const file of ["Deploy.ps1", "site/index.html"]) {
      const project = tempDir("detect-");
      seed(project, { [file]: "\n" });
      const restore = gitAnswers([[["ls-files"], { stdout: `${file}\0` }]]);
      try {
        assert.equal(readPosture(project).posture, "maintenance", file);
      } finally {
        restore();
      }
    }
  });

  it("declares Gradle from a build.gradle.kts", () => {
    const project = tempDir("detect-");
    seed(project, { "build.gradle.kts": "\n" });
    assert.equal(detectEcosystems(project)[0]?.key, "gradle");
  });
});
