# Neural Activity Resource app

Code for the Neural Activity Resource app.

This is an experimental interface for in-depth metadata in the [EBRAINS Knowledge Graph](https://kg.ebrains.eu).
It is not yet intended for public use.

Copyright 2017, Centre National de la Recherche Scientifique and Forschungszentrum Jülich;
Copyright 2018-2024 Centre National de la Recherche Scientifique

Code is licenced under the Apache 2.0 licence.

## Developers' Guide

The app is implemented using React Router v7, with Material UI for layout and design.
Data are retrieved from the EBRAINS Knowledge Graph using the [KG Core API](https://docs.kg.ebrains.eu/).

### Setting up a development environment

Ensure you have Node.js version 22, as used by the CI pipeline and the Docker build.
[nvm](https://github.com/nvm-sh/nvm) is a helpful tool for managing your Node versions.

The main code repository is https://gitlab.ebrains.eu/data-services/neural-activity-resource.
You should fork this into your own account.

  $ git clone https://gitlab.ebrains.eu/<your account>/neural-activity-resource

  $ cd neural-activity-resource/apps/nar-v3
  $ npm install

To run a development server, you will need to obtain an EBRAINS IAM authorization token.
Copy `.env.local.example` to `.env.local` and paste the token in as `VITE_DEV_TOKEN`, then run:

  $ npm run dev

`.env.local` is gitignored, and no edit to `src/main.jsx` is needed. Tokens expire, so
expect to repeat this periodically.

Before committing changes, make sure the test suite passes and the code lints cleanly:

  $ npm run test
  $ npm run lint

`npm run test` includes tests that query the live Knowledge Graph; those have "KG" in
their name, and `npm run testci` runs everything else. The CI pipeline runs `testci` and
`lint`, so lint errors will fail the build.

To see which code needs more tests:

  $ npm run coverage


### Deployment

GitLab CI builds a Docker image on every push and pushes it to
`docker-registry.ebrains.eu/neuralactivity/nar-app-v3`: tag `dev` from the `development`
branch, tag `prod` from `main`. See `.gitlab-ci.yml` and the "deployment" folder for the
build itself.

The app runs on Kubernetes in the `metadata-utils` namespace, deployed from the Helm
chart under `metadata-utils/neural-activity-resource` in
https://gitlab.ebrains.eu/cnrs-neuroinformatics/ebrains-components, and tracked by
ArgoCD.

| Environment | URL | Image tag |
| ----------- | --- | --------- |
| Development | https://nar.apps.dev-adacloud.ebrains.eu | `dev` |
| Production | (chart exists, not currently deployed) | `prod` |

Both tags are mutable, so pushing a new image changes nothing that ArgoCD can see: a
green pipeline does not deploy the new version. To roll it out, restart the deployment
so that a new pod pulls the current image:

  $ kubectl --context dev-adacloud -n metadata-utils rollout restart deployment/nar
  $ kubectl --context dev-adacloud -n metadata-utils rollout status deployment/nar


## Acknowledgements
This open source software code was developed in part or in whole in the Human Brain Project, funded from the European Union's Horizon 2020 Framework Programme for Research and Innovation under Specific Grant Agreement 945539 (Human Brain Project SGA3), and in EBRAINS 2.0, funded from the EU Horizon Europe programme under grant agreement 101147319.
