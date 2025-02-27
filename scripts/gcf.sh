set -e

# gcf will automatically call `npm run build`.
# This will created `dist_gcf/gcf.js`
#
# This file is referenced in `package.json` as "main".

gcloud --project memo-io1 \
  functions deploy al \
  --gen2 --region=us-central1 --runtime=nodejs22 --source=. --entry-point=helloGET --trigger-http
