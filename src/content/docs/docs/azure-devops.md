---
title: Azure DevOps
description: Same idea, in an Azure pipeline.
---

```yaml
steps:
  - script: curl -fsSL countermark.sh/install | sh && echo "##vso[task.prependpath]$HOME/.local/bin"
    displayName: Install Countermark
  - script: countermark run --gate 75
    displayName: Run Countermark
    env:
      AZURE_CLIENT_SECRET: $(AZURE_CLIENT_SECRET)
  - script: countermark report --format junit
    displayName: Export JUnit
    condition: always()
  - task: PublishTestResults@2
    condition: always()
    inputs:
      testResultsFiles: countermark-junit.xml
```

`run` exits with code 1 when the score is below the gate, so the step fails. `countermark report --format junit` writes `countermark-junit.xml` from the same run, with one test case per test. Unclear answers count as failures in JUnit, so they're visible. Each test then shows in the Tests tab, so people can see failures without opening the report.

Map secret variables into the step's environment with `env:`, as above. Azure Pipelines doesn't pass secret variables to scripts unless you do.
