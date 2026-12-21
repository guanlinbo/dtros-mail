def avatar_request(conn, owner, payload):
    """Only fixed-size RGB pixels are accepted. Ownership comes from the existing login."""
    import base64
    if not owner:
        return 401, {'error':'unauthorized'}
    owner=owner.strip().lower()
    domain=owner.rpartition('@')[2]
    bad=(400,{'error':'invalid avatar request'})
    if not isinstance(payload,dict):return bad
    action=payload.get('action')
    conn.execute('CREATE TABLE IF NOT EXISTS profile_photos(email TEXT PRIMARY KEY,rgb BLOB NOT NULL,thumb BLOB NOT NULL,shared INTEGER NOT NULL DEFAULT 0)')
    def encode(data):
        return base64.b64encode(data).decode('ascii')
    if action=='get':
        row=conn.execute('SELECT rgb,shared FROM profile_photos WHERE email=?',(owner,)).fetchone()
        return 200, {'rgb':encode(row[0]) if row else '', 'shared':bool(row and row[1])}
    if action=='lookup':
        emails=payload.get('emails')
        if not isinstance(emails,list) or len(emails)>16:return bad
        keys={e.strip().lower() for e in emails if isinstance(e,str) and len(e)<=254 and e.strip().lower().endswith('@'+domain)}
        if not keys:return 200,{'photos':{}}
        sql='SELECT email,thumb FROM profile_photos WHERE shared=1 AND email IN ('+','.join('?' for _ in keys)+')'
        return 200,{'photos':{k:encode(v) for k,v in conn.execute(sql,tuple(keys))}}
    if action=='remove':
        conn.execute('DELETE FROM profile_photos WHERE email=?',(owner,))
    elif action=='save':
        data=payload.get('rgb')
        share=payload.get('shared',False)
        if not isinstance(data,str) or len(data)!=82944 or not isinstance(share,bool):return bad
        try: rgb=base64.b64decode(data,validate=True)
        except ValueError:return bad
        if len(rgb)!=144*144*3:return bad
        thumb=b''.join(rgb[i:i+3] for y in range(1,144,3) for i in range(y*432+3,(y+1)*432,9))
        conn.execute('INSERT OR REPLACE INTO profile_photos(email,rgb,thumb,shared) VALUES(?,?,?,?)',(owner,rgb,thumb,share))
    else:return bad
    conn.commit()
    return 200,{'ok':True}
