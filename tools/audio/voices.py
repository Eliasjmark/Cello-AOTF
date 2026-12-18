# Kör i projektroten med sökvägen till lokala modellfiler som första argument.
import base64
import espeakng_loader as e, ctypes as ct, numpy as np,onnxruntime as ort,re,json,sys,subprocess
from pathlib import Path
root=Path(sys.argv[1])
lib=e.load_library(); lib.espeak_Initialize(2,0,e.get_data_path().encode(),0)
lib.espeak_TextToPhonemes.restype=ct.c_char_p
opts=ort.SessionOptions();opts.intra_op_num_threads=3;opts.inter_op_num_threads=1
net=ort.InferenceSession(str(root/'model.onnx'),opts,providers=['CPUExecutionProvider'])
vocab=json.loads((root/'tokenizer.json').read_text())['model']['vocab']
cast={'Maren':('af_sky',1.18,.92),'Lyra':('bf_emma',.98,.93),'Kael':('am_puck',1.03,1.02),'Cello':('am_puck',1.19,.99),'Vane':('am_michael',.91,.96),'Seren':('af_bella',1.02,1.08),'Rhea':('bf_alice',.88,.84),'Kronos':('bm_george',.69,.86),'Loki':('am_fenrir',1,.98),'Anubis':('am_michael',.8,.87),'Narrator':('bm_lewis',.96,.97),'Typhon':('am_adam',.74,.94),'Thrym':('am_fenrir',.76,.86),'Ammit':('af_nicole',.72,.92),'Apophis':('af_sarah',.75,.91),'Bjarke':('bm_george',.86,1),'Hakon':('am_adam',1,.94),'Corwin':('am_michael',1.04,1.01),'Gull':('am_puck',1.14,1.06),'Nerissa':('af_heart',.95,.94),'Ylva':('af_sky',1.05,1.03),'Sigrun':('bf_alice',1,1)}
cast.update({'Hollis':('am_fenrir',.96,.97),'Fenwick':('bm_lewis',.91,.92),'Odo':('bm_george',.95,.89),'Tilly':('af_heart',1.18,1.05),'Garrick':('am_michael',.89,1),'Doran':('am_adam',.95,.98),'Pell':('am_puck',1,1.04),'Mira':('af_bella',1.15,1.03),'Tob':('am_puck',1.22,1.08),'Nell':('bf_emma',1.05,1),'Bram':('am_michael',.91,1),'Hamid':('bm_lewis',1.06,1.06),'Tarek':('am_fenrir',.98,.96),'Sabi':('af_sky',1.18,1.08),'Marlo':('bm_george',1.04,1.03),'Wren':('af_heart',1.05,.98),'Ida':('bf_alice',.98,1),'Ilo':('am_puck',1.21,.99),'Edda':('bf_emma',.85,.89),'Mags':('af_nicole',.98,1.01),'Rosa':('af_bella',.98,1.01)})
def phonemes(text,us):
 assert lib.espeak_SetVoiceByName(b'en-us' if us else b'en')==0
 out=''
 for i,chunk in enumerate(re.split('([.,;:!?…—]+)',text.replace('Cello','Chello').replace('...','…'))):
  if i%2:out+=chunk+' ';continue
  p=ct.c_char_p(chunk.strip().encode())
  while p.value:out+=lib.espeak_TextToPhonemes(ct.byref(p),1,2).decode()
 for a,b in [('tʃ','ʧ'),('dʒ','ʤ'),('r','ɹ'),('ɚ','əɹ'),('aɪ','I'),('aʊ','W'),('eɪ','A'),('oʊ','O'),('ɔɪ','Y'),('əʊ','Q'),('ɝ','ɜɹ'),('ɫ','l'),('ː','' if us else 'ː')]:out=out.replace(a,b)
 return [vocab[c] for c in out.strip() if c in vocab]
for i,r in enumerate(json.load(open('voices/script.json'))):
 target=Path('voices')/r['file']
 if target.exists() or not target.name.endswith('.ogg.b64'):continue
 path=target.with_suffix('')
 if path.exists():continue
 w='Loki' if r['who']=='???' else r['who'];v,pitch,speed=cast.get(w,('af_sarah',1,1))
 ids=phonemes(r['text'],v[0]=='a')
 style=np.fromfile(root/(v+'.bin'),np.float32).reshape(-1,256)[[len(ids)]]
 wav=net.run(None,{'input_ids':np.array([[0,*ids,0]],np.int64),'style':style,'speed':np.array([speed],np.float32)})[0].reshape(-1)
 effect=f'asetrate={round(24000*pitch)},aresample=24000,atempo={1/pitch:.4f},highpass=f=58'
 if w in ['Kronos','Ammit','Anubis','Typhon','Apophis','Thrym']:effect+=',bass=g=5,chorus=0.6:0.8:38|51:0.4|0.28:0.24|0.35:2|3,aecho=0.82:0.8:94|207:0.38|0.21'
 if w=='Loki':effect+=',vibrato=f=2:d=0.27,aecho=0.83:0.82:130:0.37'
 subprocess.run(['ffmpeg','-loglevel','error','-threads','1','-f','f32le','-ar','24000','-ac','1','-i','pipe:0','-af',effect+',acompressor=threshold=0.12:ratio=3:makeup=1.6,alimiter=limit=0.93','-c:a','libopus','-b:a','32k',str(path)],check=True,input=wav.tobytes())
 target.write_bytes(base64.b64encode(path.read_bytes()))
 path.unlink()
 print(i,w,len(wav)/24000,target)
