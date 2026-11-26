from pathlib import Path
import zipfile
root=Path(__file__).resolve().parents[1]
with zipfile.ZipFile(root/'public/3pees-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in ['README.md','package.json']:
        z.write(root/name,'3pees/'+name)
    for folder in ['public','worker','scripts','drizzle','tests']:
        for f in (root/folder).rglob('*'):
            if not f.is_file() or f.suffix=='.zip':
                continue
            target='3pees/'+str(f.relative_to(root))
            if f.name=='auth-config.js':
                z.writestr(target,'export const OWNER_EMAIL_HASH = "REPLACE_WITH_SHA256_OF_AUTHORIZED_OWNER_EMAIL";\n')
            else:
                z.write(f,target)
    assert z.testzip() is None
print('Source archive verified; authorization configuration replaced with a placeholder.')
