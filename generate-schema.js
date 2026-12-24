const fs = require('fs');
const path = require('path');

// قراءة ملف الـ SQL
const sqlContent = fs.readFileSync('./school.sql', 'utf8');

// دالة لتحويل أسماء الجداول إلى صيغة Strapi (kebab-case)
const toApiName = (name) => {
    return name
        .replace(/([a-z])([A-Z])/g, '$1-$2') // لتحويل classRoom إلى class-room
        .replace(/_/g, '-')                  // لتحويل class_routine إلى class-routine
        .toLowerCase();
};

// استخراج الجداول
const tableRegex = /CREATE TABLE\s+`([^`]+)`\s*\(([\s\S]*?)\)\s*ENGINE/g;
let match;
const tables = [];

while ((match = tableRegex.exec(sqlContent)) !== null) {
    tables.push({ name: match[1], body: match[2] });
}

// دالة لتحويل أنواع بيانات SQL إلى أنواع Strapi
const mapType = (sqlType) => {
    sqlType = sqlType.toLowerCase();
    if (sqlType.includes('tinyint(1)')) return { type: 'boolean' };
    if (sqlType.includes('int')) return { type: 'integer' };
    if (sqlType.includes('varchar')) return { type: 'string' };
    if (sqlType.includes('text')) return { type: 'text' };
    if (sqlType.includes('datetime') || sqlType.includes('timestamp')) return { type: 'datetime' };
    if (sqlType.includes('date')) return { type: 'date' };
    if (sqlType.includes('time')) return { type: 'time' };
    if (sqlType.includes('decimal')) return { type: 'decimal' };
    if (sqlType.includes('enum')) {
        const enumMatch = sqlType.match(/\((.*?)\)/);
        if (enumMatch) {
            const enums = enumMatch[1].replace(/'/g, '').split(',');
            return { type: 'enumeration', enum: enums };
        }
    }
    return { type: 'string' };
};

tables.forEach(table => {
    const tableName = table.name;
    const apiName = toApiName(tableName);
    const attributes = {};
    
    const lines = table.body.split('\n').map(l => l.trim()).filter(l => l);
    const foreignKeys = [];
    
    lines.forEach(line => {
        // 1. البحث عن المفاتيح الخارجية (العلاقات) في أسطر CONSTRAINT
        const fkMatch = line.match(/FOREIGN KEY\s*\(\s*`([^`]+)`\s*\)\s*REFERENCES\s*`([^`]+)`/i);
        if (fkMatch) {
            foreignKeys.push({ col: fkMatch[1], target: fkMatch[2] });
            return;  
        }
        
        // تخطي أسطر الـ Keys الأخرى
        if (line.startsWith('PRIMARY KEY') || line.startsWith('KEY') || line.startsWith('CONSTRAINT') || line.startsWith('UNIQUE')) {
            return;
        }
        
        // 2. البحث عن الأعمدة العادية
        const colMatch = line.match(/^`([^`]+)`\s+(.*)/);
        if (colMatch) {
            const colName = colMatch[1];
            let colType = colMatch[2];
            
            colType = colType.replace(/\s+(NOT NULL|DEFAULT|UNIQUE|COMMENT|AUTO_INCREMENT).*/i, '').trim();
            
            // تخطي المفاتيح الأساسية (Primary Keys)
            if (colName.toLowerCase() === `${tableName}_id`.toLowerCase() || colName.toLowerCase() === 'id') return;
            
            // إذا كان العمود هو foreign key، لا تضفه كـ integer عادي
            const isFk = foreignKeys.some(fk => fk.col === colName);
            if (isFk) return;

            attributes[colName] = mapType(colType);
        }
    });
    
    // 3. إضافة العلاقات (Relations)
    foreignKeys.forEach(fk => {
        const targetApiName = toApiName(fk.target);
        const relationName = fk.col.replace(/_id$/i, ''); 
        
        // معالجة خاصة لجدول admin لتجنب التعارض مع نظام Strapi
        const finalTarget = targetApiName === 'admin' ? 'school-admin' : targetApiName;
        
        attributes[relationName] = {
            type: 'relation',
            relation: 'manyToOne',
            target: `api::${finalTarget}.${finalTarget}`
        };
    });

    // بناء هيكل الـ schema.json
    const schema = {
        kind: 'collectionType',
        collectionName: tableName,
        info: {
            singularName: apiName === 'admin' ? 'school-admin' : apiName,
            pluralName: (apiName === 'admin' ? 'school-admin' : apiName) + 's',
            displayName: tableName.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
        },
        options: { draftAndPublish: false },
        attributes: attributes
    };

    // إنشاء المجلدات وكتابة الملف
    const finalApiName = apiName === 'admin' ? 'school-admin' : apiName;
    const dirPath = path.join(__dirname, 'src', 'api', finalApiName, 'content-types', finalApiName);
    fs.mkdirSync(dirPath, { recursive: true });
    fs.writeFileSync(path.join(dirPath, 'schema.json'), JSON.stringify(schema, null, 2));
    console.log(`✅ تم إنشاء الـ Schema لـ: ${finalApiName}`);
});

console.log('\n🎉 تم الانتهاء! تم إنشاء جميع الجداول والعلاقات في مجلد src/api/');