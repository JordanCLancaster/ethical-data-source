// Quiet entry screens are intentionally separate from the signed-in workspace.
export const ACCOUNT_SCREEN = `
*{box-sizing:border-box}body{margin:0;background:#f4f5f1;color:#162b25;font:16px/1.5 system-ui,sans-serif}
.auth-shell{width:min(100% - 40px,418px);margin:56px auto 30px}
.auth-header{margin-bottom:18px}.auth-back{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:14px;font-weight:650;margin-bottom:7px}.auth-brand{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:690;letter-spacing:-.015em;text-decoration:none;color:#223a31}
.auth-brand img{width:29px;height:31px;object-fit:contain}
.auth-card{background:#fff;border:1px solid #d4dcd5;border-radius:12px;padding:29px 31px 25px}
h1{font:600 2rem/1.15 Georgia,serif;letter-spacing:-.035em;margin:0 0 24px;color:#152a23}
.auth-field{margin:0 0 16px}label{font-size:14px;font-weight:680}
.auth-field label{display:block;margin-bottom:5px}.auth-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.auth-row a{font-size:13px}a,.auth-link{color:#245447;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;cursor:pointer}a:hover,.auth-link:hover{text-decoration-thickness:2px}
input:not([type=checkbox]){width:100%;height:45px;border:1px solid #879b92;border-radius:6px;padding:0 12px;background:#fff;font:inherit;color:inherit}
input:focus-visible,a:focus-visible,button:focus-visible{outline:2px solid #2e6c58;outline-offset:3px}
.auth-primary{width:100%;min-height:46px;color:#fff;background:#234d41;border:0;border-radius:6px;font:700 15px system-ui;cursor:pointer;margin:4px 0 0}
.auth-link{font:inherit;background:none;border:0;padding:0;cursor:pointer}
.auth-code{text-align:center;margin:14px 0 0;font-size:14px}.auth-new{border-top:1px solid #e0e5e0;margin:21px 0 0;padding-top:17px;text-align:center;font-size:14px;color:#41564d}
.auth-new a{font-weight:675;margin-left:3px}.auth-guest{text-align:center;color:#465a50;font-size:13px;margin:15px 0}
.auth-guest a{font-weight:610}.auth-help{font-size:14px;color:#41564d}.auth-alert{font-size:14px;color:#8b1b16}
.auth-check{display:flex;align-items:flex-start;gap:8px;margin:12px 0}.auth-check input{width:18px;height:18px;flex:none;margin:3px 0 0}
.auth-footer{border-top:1px solid #d4dcd5;margin-top:24px;padding:13px 0 5px;color:#41564d;font-size:13px}.auth-footer nav{display:flex;flex-wrap:wrap;column-gap:16px}.auth-footer nav a{display:inline-flex;align-items:center;min-height:32px}.auth-footer p{margin:7px 0 2px}
@media(max-width:520px){body{background:#fff}.auth-shell{width:calc(100% - 40px);margin:27px auto 22px}.auth-header{margin-bottom:22px}.auth-card{padding:0;border:0;border-radius:0}h1{font-size:1.625rem}.auth-guest{margin-top:19px}}
`;
